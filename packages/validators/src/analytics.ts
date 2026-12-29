import { z } from "zod";

export const analyticsEventSchema = z.object({
  eventType: z.enum([
    "PRODUCT_VIEW",
    "CATEGORY_VIEW",
    "COLLECTION_VIEW",
    "SEARCH",
    "PRODUCT_SHARE",
    "WHATSAPP_ORDER_CLICK",
    "WHATSAPP_SUPPORT_CLICK",
    "CAMPAIGN_REFERRAL",
  ]),
  productId: z.string().max(64).optional().nullable(),
  categoryId: z.string().max(64).optional().nullable(),
  collectionId: z.string().max(64).optional().nullable(),
  campaignId: z.string().max(64).optional().nullable(),
  searchQuery: z.string().trim().max(120).optional().nullable(),
  searchResultCount: z.number().int().nonnegative().optional().nullable(),
  searchEngine: z.string().trim().max(40).optional().nullable(),
  path: z.string().trim().max(300).optional(),
  utmSource: z.string().trim().max(80).optional().nullable(),
  utmCampaign: z.string().trim().max(120).optional().nullable(),
});
