import crypto from "node:crypto";
import {
  prisma,
  Prisma,
  MessageDeliveryStatus,
  MessageDirection,
  RecipientStatus,
  WebhookProcessingStatus,
} from "@repo/database";
import { OPT_OUT_KEYWORDS } from "@repo/config";
import {
  sendFreeformTextViaCloudApi,
  sendTemplateViaCloudApi,
} from "@repo/integrations/whatsapp";
import {
  createLogger,
  normalizePhoneE164,
  shouldAdvanceRecipientWebhookStatus,
} from "@repo/utils";
import { sendConversationReplySchema } from "@repo/validators";
import { processOptOutByPhone } from "./consent.service";

const logger = createLogger("services:whatsapp-webhook");

interface MetaWebhookPayload {
  entry?: Array<{
    changes?: Array<{
      field?: string;
      value?: {
        contacts?: Array<{ wa_id: string; profile?: { name?: string } }>;
        messages?: Array<{
          id: string;
          from: string;
          timestamp: string;
          type: string;
          text?: { body: string };
          button?: { text: string };
        }>;
        statuses?: Array<{
          id: string;
          status: "sent" | "delivered" | "read" | "failed";
          timestamp: string;
          recipient_id?: string;
          errors?: Array<{ code?: number; title?: string; message?: string }>;
        }>;
      };
    }>;
  }>;
}

function isOptOutMessage(text: string): boolean {
  const normalized = text.trim().toUpperCase();
  return OPT_OUT_KEYWORDS.some(
    (kw) => normalized === kw || normalized.startsWith(`${kw} `)
  );
}

/**
 * Idempotently processes Meta WhatsApp Cloud API webhook events (statuses & inbound messages).
 * Enforces deterministic deduplication and monotonic delivery state transitions.
 */
export async function processWhatsAppWebhookPayload(rawPayload: unknown) {
  const payload = rawPayload as MetaWebhookPayload;
  let processedEvents = 0;
  let skippedDuplicates = 0;

  for (const entry of payload.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const value = change.value;
      if (!value) continue;

      // 1. Delivery Status Updates
      for (const st of value.statuses ?? []) {
        const dedupeKey = crypto
          .createHash("sha256")
          .update(`status:${st.id}:${st.status}:${st.timestamp}`)
          .digest("hex");

        const existingEvent = await prisma.webhookEvent.findUnique({
          where: { dedupeKey },
        });
        if (existingEvent) {
          skippedDuplicates++;
          continue;
        }

        const eventRec = await prisma.webhookEvent.create({
          data: {
            dedupeKey,
            eventType: `status.${st.status}`,
            providerMessageId: st.id,
            processingStatus: WebhookProcessingStatus.RECEIVED,
            summary: { status: st.status, timestamp: st.timestamp } as Prisma.InputJsonValue,
          },
        });

        try {
          const eventDate = st.timestamp
            ? new Date(Number(st.timestamp) * 1000)
            : new Date();

          const recipient = await prisma.campaignRecipient.findUnique({
            where: { providerMessageId: st.id },
          });

          const mappedStatus: Record<typeof st.status, "SENT" | "DELIVERED" | "READ" | "FAILED"> = {
            sent: "SENT",
            delivered: "DELIVERED",
            read: "READ",
            failed: "FAILED",
          };
          const incoming = mappedStatus[st.status];

          if (recipient && shouldAdvanceRecipientWebhookStatus(recipient.status, incoming)) {
            await prisma.campaignRecipient.update({
              where: { id: recipient.id },
              data: {
                status: incoming as RecipientStatus,
                ...(incoming === "SENT" ? { sentAt: recipient.sentAt ?? eventDate } : {}),
                ...(incoming === "DELIVERED"
                  ? {
                      sentAt: recipient.sentAt ?? eventDate,
                      deliveredAt: recipient.deliveredAt ?? eventDate,
                    }
                  : {}),
                ...(incoming === "READ"
                  ? {
                      sentAt: recipient.sentAt ?? eventDate,
                      deliveredAt: recipient.deliveredAt ?? eventDate,
                      readAt: recipient.readAt ?? eventDate,
                    }
                  : {}),
                ...(incoming === "FAILED"
                  ? {
                      failureCode: st.errors?.[0]?.code
                        ? String(st.errors[0].code)
                        : "WEBHOOK_FAILED",
                      failureReason:
                        st.errors?.[0]?.message ||
                        st.errors?.[0]?.title ||
                        "Delivery failed per Meta webhook",
                    }
                  : {}),
              },
            });
          }

          // Also update 1-to-1 inbox message status if present
          const msgStatusMap: Record<typeof st.status, MessageDeliveryStatus> = {
            sent: MessageDeliveryStatus.SENT,
            delivered: MessageDeliveryStatus.DELIVERED,
            read: MessageDeliveryStatus.READ,
            failed: MessageDeliveryStatus.FAILED,
          };
          await prisma.message.updateMany({
            where: { providerMessageId: st.id },
            data: { status: msgStatusMap[st.status] },
          });

          await prisma.webhookEvent.update({
            where: { id: eventRec.id },
            data: {
              processingStatus: WebhookProcessingStatus.PROCESSED,
              processedAt: new Date(),
            },
          });
          processedEvents++;
        } catch (err) {
          logger.error("Failed processing webhook status event", {
            dedupeKey,
            error: err instanceof Error ? err.message : "Unknown error",
          });
          await prisma.webhookEvent.update({
            where: { id: eventRec.id },
            data: {
              processingStatus: WebhookProcessingStatus.FAILED,
              errorMessage: err instanceof Error ? err.message : "Unknown error",
            },
          });
        }
      }

      // 2. Inbound Customer Messages
      const profileNameMap = new Map<string, string>();
      for (const c of value.contacts ?? []) {
        if (c.wa_id && c.profile?.name) {
          profileNameMap.set(c.wa_id, c.profile.name);
        }
      }

      for (const msg of value.messages ?? []) {
        const dedupeKey = crypto
          .createHash("sha256")
          .update(`inbound:${msg.id}`)
          .digest("hex");

        const existingEvent = await prisma.webhookEvent.findUnique({
          where: { dedupeKey },
        });
        if (existingEvent) {
          skippedDuplicates++;
          continue;
        }

        const eventRec = await prisma.webhookEvent.create({
          data: {
            dedupeKey,
            eventType: `message.${msg.type}`,
            providerMessageId: msg.id,
            processingStatus: WebhookProcessingStatus.RECEIVED,
          },
        });

        try {
          const norm = normalizePhoneE164(`+${msg.from.replace(/\D/g, "")}`, "IN");
          const normalizedPhone = norm.e164 ?? `+${msg.from.replace(/\D/g, "")}`;
          const textBody = msg.text?.body ?? msg.button?.text ?? `[${msg.type} message]`;
          const msgTime = msg.timestamp
            ? new Date(Number(msg.timestamp) * 1000)
            : new Date();

          const linkedContact = await prisma.contact.findUnique({
            where: { normalizedPhone },
            select: { id: true, name: true },
          });

          const displayName =
            linkedContact?.name ??
            profileNameMap.get(msg.from) ??
            normalizedPhone;

          const conversation = await prisma.conversation.upsert({
            where: { normalizedPhone },
            update: {
              contactId: linkedContact?.id ?? undefined,
              displayName,
              lastMessagePreview: textBody.slice(0, 140),
              lastMessageAt: msgTime,
              lastInboundAt: msgTime,
              unreadCount: { increment: 1 },
            },
            create: {
              contactId: linkedContact?.id ?? null,
              normalizedPhone,
              displayName,
              lastMessagePreview: textBody.slice(0, 140),
              lastMessageAt: msgTime,
              lastInboundAt: msgTime,
              unreadCount: 1,
            },
          });

          await prisma.message.upsert({
            where: { providerMessageId: msg.id },
            update: {},
            create: {
              conversationId: conversation.id,
              direction: MessageDirection.INBOUND,
              messageType: msg.type.toUpperCase(),
              body: textBody,
              providerMessageId: msg.id,
              status: MessageDeliveryStatus.DELIVERED,
              createdAt: msgTime,
            },
          });

          // Automatic opt-out keyword detection (STOP / UNSUBSCRIBE / CANCEL PROMOTIONS)
          if (isOptOutMessage(textBody)) {
            await processOptOutByPhone({
              phone: normalizedPhone,
              source: "WHATSAPP_INBOUND_STOP",
              reason: `Opted out via WhatsApp reply: "${textBody.slice(0, 60)}"`,
            });
          }

          await prisma.webhookEvent.update({
            where: { id: eventRec.id },
            data: {
              processingStatus: WebhookProcessingStatus.PROCESSED,
              processedAt: new Date(),
            },
          });
          processedEvents++;
        } catch (err) {
          logger.error("Failed processing inbound WhatsApp message", {
            dedupeKey,
            error: err instanceof Error ? err.message : "Unknown error",
          });
          await prisma.webhookEvent.update({
            where: { id: eventRec.id },
            data: {
              processingStatus: WebhookProcessingStatus.FAILED,
              errorMessage: err instanceof Error ? err.message : "Unknown error",
            },
          });
        }
      }
    }
  }

  return { processedEvents, skippedDuplicates };
}

export async function listConversations(search?: string) {
  return prisma.conversation.findMany({
    where: search
      ? {
          OR: [
            { displayName: { contains: search, mode: "insensitive" } },
            { normalizedPhone: { contains: search } },
          ],
        }
      : {},
    orderBy: { lastMessageAt: "desc" },
    take: 50,
    include: {
      contact: {
        select: { id: true, consentStatus: true, isSuppressed: true },
      },
    },
  });
}

export async function getConversationMessages(conversationId: string) {
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: {
      contact: { select: { id: true, consentStatus: true, isSuppressed: true } },
      messages: { orderBy: { createdAt: "asc" }, take: 200 },
    },
  });
  if (!conversation) return null;

  if (conversation.unreadCount > 0) {
    await prisma.conversation.update({
      where: { id: conversationId },
      data: { unreadCount: 0 },
    });
  }

  const windowOpen =
    conversation.lastInboundAt !== null &&
    Date.now() - conversation.lastInboundAt.getTime() < 24 * 60 * 60 * 1000;

  return { ...conversation, is24HourWindowOpen: windowOpen };
}

export async function sendAdminConversationReply(rawInput: unknown) {
  const data = sendConversationReplySchema.parse(rawInput);
  const conversation = await prisma.conversation.findUnique({
    where: { id: data.conversationId },
  });
  if (!conversation) throw new Error("Conversation not found");

  const windowOpen =
    conversation.lastInboundAt !== null &&
    Date.now() - conversation.lastInboundAt.getTime() < 24 * 60 * 60 * 1000;

  if (data.type === "TEXT") {
    if (!windowOpen) {
      throw new Error(
        "The 24-hour customer service window is closed. Send an approved WhatsApp template instead."
      );
    }
    if (!data.textBody?.trim()) {
      throw new Error("Message body is required.");
    }

    const sendRes = await sendFreeformTextViaCloudApi({
      toE164: conversation.normalizedPhone,
      textBody: data.textBody.trim(),
    });

    const msg = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        direction: MessageDirection.OUTBOUND,
        messageType: "TEXT",
        body: data.textBody.trim(),
        providerMessageId: sendRes.providerMessageId ?? null,
        status: sendRes.ok ? MessageDeliveryStatus.SENT : MessageDeliveryStatus.FAILED,
        errorReason: sendRes.errorMessage ?? null,
      },
    });

    await prisma.conversation.update({
      where: { id: conversation.id },
      data: {
        lastMessagePreview: data.textBody.trim().slice(0, 140),
        lastMessageAt: new Date(),
      },
    });

    return { message: msg, sendResult: sendRes };
  }

  if (!data.templateId) {
    throw new Error("Template ID is required when sending a template message.");
  }

  const template = await prisma.whatsAppTemplate.findUnique({
    where: { id: data.templateId },
  });
  if (!template || template.approvalStatus !== "APPROVED") {
    throw new Error("Selected template is unavailable or not approved.");
  }

  const vars = ((template.variables as string[]) ?? []).map(
    (k) => data.templateVariables?.[k] ?? ""
  );
  const sendRes = await sendTemplateViaCloudApi({
    toE164: conversation.normalizedPhone,
    templateName: template.name,
    language: template.language,
    bodyVariables: vars,
  });

  const msg = await prisma.message.create({
    data: {
      conversationId: conversation.id,
      direction: MessageDirection.OUTBOUND,
      messageType: "TEMPLATE",
      body: `[Template: ${template.name}] ${template.bodyText}`,
      providerMessageId: sendRes.providerMessageId ?? null,
      status: sendRes.ok ? MessageDeliveryStatus.SENT : MessageDeliveryStatus.FAILED,
      errorReason: sendRes.errorMessage ?? null,
    },
  });

  await prisma.conversation.update({
    where: { id: conversation.id },
    data: {
      lastMessagePreview: `[Template: ${template.name}]`,
      lastMessageAt: new Date(),
    },
  });

  return { message: msg, sendResult: sendRes };
}
