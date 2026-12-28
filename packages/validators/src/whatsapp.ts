import { z } from "zod";

export const createWhatsAppTemplateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9_]+$/, "Template name must be lowercase alphanumeric and underscores"),
  language: z.string().trim().min(2).max(16).default("en"),
  category: z.enum(["MARKETING", "UTILITY", "AUTHENTICATION"]),
  headerType: z.enum(["NONE", "TEXT", "IMAGE", "VIDEO", "DOCUMENT"]).default("NONE"),
  headerText: z.string().trim().max(160).optional().nullable(),
  bodyText: z.string().trim().min(5).max(1024),
  footerText: z.string().trim().max(60).optional().nullable(),
  buttons: z
    .array(
      z.object({
        type: z.enum(["URL", "QUICK_REPLY"]),
        text: z.string().trim().min(1).max(25),
        url: z.string().url().optional(),
      })
    )
    .max(3)
    .default([]),
});

export const sendConversationReplySchema = z.object({
  conversationId: z.string().min(1),
  type: z.enum(["TEXT", "TEMPLATE"]).default("TEXT"),
  textBody: z.string().trim().min(1).max(4096).optional(),
  templateId: z.string().optional(),
  templateVariables: z.record(z.string(), z.string()).optional(),
});
