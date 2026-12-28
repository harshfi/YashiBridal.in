import { z } from "zod";
import { normalizePhoneE164 } from "@repo/utils";

export const e164PhoneSchema = z
  .string()
  .trim()
  .min(8, "Phone number is too short")
  .max(24, "Phone number is too long")
  .transform((val, ctx) => {
    const normalized = normalizePhoneE164(val, "IN");
    if (!normalized.valid || !normalized.e164) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: normalized.error || "Invalid phone number",
      });
      return z.NEVER;
    }
    return normalized.e164;
  });

export const createContactSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  phone: e164PhoneSchema,
  email: z.string().trim().email().optional().nullable().or(z.literal("")),
  country: z.string().trim().min(2).max(2).default("IN"),
  city: z.string().trim().max(100).optional().nullable(),
  source: z.string().trim().max(60).default("MANUAL"),
  consentStatus: z.enum(["UNKNOWN", "OPTED_IN", "OPTED_OUT"]).default("UNKNOWN"),
  consentSource: z.string().trim().max(100).optional().nullable(),
  consentEvidenceRef: z.string().trim().max(255).optional().nullable(),
  tags: z.array(z.string().trim().min(1).max(50)).default([]),
});

export const updateContactSchema = createContactSchema.partial().extend({
  isSuppressed: z.boolean().optional(),
  suppressionReason: z.string().trim().max(240).optional().nullable(),
});

export const contactFilterQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  consentStatus: z.enum(["UNKNOWN", "OPTED_IN", "OPTED_OUT"]).optional(),
  tagId: z.string().optional(),
  source: z.string().trim().max(60).optional(),
  suppressed: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === "true")),
  archived: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

export const segmentRulesSchema = z.object({
  consentStatuses: z.array(z.enum(["UNKNOWN", "OPTED_IN", "OPTED_OUT"])).optional(),
  tagIds: z.array(z.string()).optional(),
  sources: z.array(z.string()).optional(),
  countries: z.array(z.string()).optional(),
  cities: z.array(z.string()).optional(),
  createdAfter: z.string().datetime().optional(),
  createdBefore: z.string().datetime().optional(),
  subscribedAfter: z.string().datetime().optional(),
  engagedCampaignId: z.string().optional(),
  excludeSuppressed: z.boolean().default(true),
});

export const createSegmentSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500).optional().default(""),
  rules: segmentRulesSchema,
});

export const publicSubscribeSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(120),
  phone: e164PhoneSchema,
  city: z.string().trim().max(80).optional(),
  explicitConsent: z.literal(true, {
    error: "You must explicitly confirm consent to receive WhatsApp updates.",
  }),
});
