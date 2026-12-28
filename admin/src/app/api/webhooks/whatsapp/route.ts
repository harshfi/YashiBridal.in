import { NextRequest, NextResponse } from "next/server";
import { verifyMetaWebhookSignature } from "@repo/integrations/whatsapp";
import { processWhatsAppWebhookPayload } from "@repo/services";
import { createLogger } from "@repo/utils";

const logger = createLogger("admin:webhooks:whatsapp");

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const mode = sp.get("hub.mode");
  const token = sp.get("hub.verify_token");
  const challenge = sp.get("hub.challenge");
  const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN?.trim();

  if (mode === "subscribe" && expectedToken && token === expectedToken && challenge) {
    return new NextResponse(challenge, { status: 200 });
  }

  return NextResponse.json(
    { error: { code: "FORBIDDEN", message: "Webhook verification failed" } },
    { status: 403 }
  );
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-hub-signature-256");

  if (!verifyMetaWebhookSignature(rawBody, signature)) {
    logger.warn("Rejected WhatsApp webhook with invalid signature");
    return NextResponse.json(
      { error: { code: "INVALID_SIGNATURE", message: "Invalid webhook signature" } },
      { status: 401 }
    );
  }

  try {
    const parsed = JSON.parse(rawBody) as unknown;
    const result = await processWhatsAppWebhookPayload(parsed);
    return NextResponse.json({ received: true, ...result }, { status: 200 });
  } catch (err) {
    logger.error("Webhook payload parse/process error", {
      error: err instanceof Error ? err.message : "Unknown error",
    });
    return NextResponse.json(
      { error: { code: "INVALID_PAYLOAD", message: "Malformed webhook payload" } },
      { status: 400 }
    );
  }
}
