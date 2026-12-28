import { z } from "zod";

export const audienceSelectionSchema = z.object({
  mode: z.enum(["ALL_OPTED_IN", "TAGS", "SEGMENTS", "IMPORTS", "CONTACTS"]),
  tagIds: z.array(z.string()).optional(),
  segmentIds: z.array(z.string()).optional(),
  importIds: z.array(z.string()).optional(),
  contactIds: z.array(z.string()).optional(),
});

export const templateVariableMappingSchema = z.object({
  variableKey: z.string().min(1).max(20),
  source: z.enum([
    "CONTACT_NAME",
    "PRODUCT_NAME",
    "PRODUCT_URL",
    "COLLECTION_URL",
    "OFFER_TEXT",
    "STATIC",
  ]),
  staticValue: z.string().max(300).optional(),
  fallbackValue: z.string().max(120).optional(),
});

export const createCampaignSchema = z.object({
  name: z.string().trim().min(3, "Campaign name is required").max(140),
  description: z.string().trim().max(600).optional().default(""),
  purpose: z.string().trim().max(120).optional().default("COLLECTION_LAUNCH"),
  templateId: z.string().min(1, "Select an approved template"),
  audienceConfig: audienceSelectionSchema,
  variableMappings: z.array(templateVariableMappingSchema).default([]),
  offerText: z.string().trim().max(240).optional(),
  productId: z.string().optional().nullable(),
  collectionId: z.string().optional().nullable(),
  headerMediaUrl: z.string().url().optional().nullable(),
  scheduledAt: z.string().datetime().optional().nullable(),
  timezone: z.string().default("Asia/Kolkata"),
  budgetCapPaise: z.number().int().positive().max(100_000_000).optional().nullable(),
  dryRun: z.boolean().default(false),
});

export const updateCampaignSchema = createCampaignSchema.partial();

export const testSendCampaignSchema = z.object({
  testPhone: z.string().trim().min(8).max(24),
  sampleContactName: z.string().trim().max(80).default("Test Customer"),
});

export const launchCampaignSchema = z.object({
  confirmLaunch: z.literal(true, {
    error: "Explicit confirmation is required to launch a campaign.",
  }),
  dryRun: z.boolean().default(false),
});
