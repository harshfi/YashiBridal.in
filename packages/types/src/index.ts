export type AdminRole =
  | "SUPER_ADMIN"
  | "CATALOG_MANAGER"
  | "CAMPAIGN_MANAGER"
  | "ANALYST";

export type ConsentStatus = "UNKNOWN" | "OPTED_IN" | "OPTED_OUT";

export type CampaignStatus =
  | "DRAFT"
  | "SCHEDULED"
  | "QUEUED"
  | "RUNNING"
  | "PAUSED"
  | "COMPLETED"
  | "CANCELLED"
  | "FAILED";

export type RecipientStatus =
  | "QUEUED"
  | "PROCESSING"
  | "SUBMITTED"
  | "SENT"
  | "DELIVERED"
  | "READ"
  | "RETRY_SCHEDULED"
  | "FAILED"
  | "SKIPPED"
  | "CANCELLED"
  | "UNKNOWN";

export type TemplateCategory = "MARKETING" | "UTILITY" | "AUTHENTICATION";

export type TemplateApprovalStatus =
  | "APPROVED"
  | "PENDING"
  | "REJECTED"
  | "PAUSED"
  | "DISABLED"
  | "IN_APPEAL";

export type AnalyticsEventType =
  | "PRODUCT_VIEW"
  | "CATEGORY_VIEW"
  | "COLLECTION_VIEW"
  | "SEARCH"
  | "PRODUCT_SHARE"
  | "WHATSAPP_ORDER_CLICK"
  | "WHATSAPP_SUPPORT_CLICK"
  | "CAMPAIGN_REFERRAL";

export type HomepageSectionType =
  | "HERO"
  | "FEATURED_COLLECTIONS"
  | "SHOP_BY_CATEGORY"
  | "FEATURED_PRODUCTS"
  | "NEW_ARRIVALS"
  | "PRODUCT_SPOTLIGHT"
  | "PROMOTIONAL_BANNER"
  | "EDITORIAL_STORY"
  | "WHATSAPP_CTA";

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    requestId?: string;
    details?: unknown;
  };
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AudienceSelectionConfig {
  mode: "ALL_OPTED_IN" | "TAGS" | "SEGMENTS" | "IMPORTS" | "CONTACTS";
  tagIds?: string[];
  segmentIds?: string[];
  importIds?: string[];
  contactIds?: string[];
}

export interface SegmentFilterRules {
  consentStatuses?: ConsentStatus[];
  tagIds?: string[];
  sources?: string[];
  countries?: string[];
  cities?: string[];
  createdAfter?: string;
  createdBefore?: string;
  subscribedAfter?: string;
  engagedCampaignId?: string;
  excludeSuppressed?: boolean;
}

export interface TemplateVariableMapping {
  variableKey: string; // e.g. "1", "2"
  source:
    | "CONTACT_NAME"
    | "PRODUCT_NAME"
    | "PRODUCT_URL"
    | "COLLECTION_URL"
    | "OFFER_TEXT"
    | "STATIC";
  staticValue?: string;
  fallbackValue?: string;
}

export interface CampaignCostEstimate {
  eligibleCount: number;
  templateCategory: TemplateCategory;
  countryBreakdown: Array<{
    country: string;
    count: number;
    unitCostInrPaise: number;
    subtotalInrPaise: number;
  }>;
  estimatedTotalInrPaise: number;
  estimatedDurationMinutes: number;
  disclaimer: string;
  isEstimate: true;
}

export interface AudienceValidationSummary {
  totalMatched: number;
  eligibleCount: number;
  duplicateExcluded: number;
  invalidPhoneExcluded: number;
  optedOutExcluded: number;
  suppressedExcluded: number;
  missingConsentExcluded: number;
}

export interface SocialLinksConfig {
  instagram?: string;
  facebook?: string;
  pinterest?: string;
  youtube?: string;
}

export interface PromotionalBannerConfig {
  enabled: boolean;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  ctaLabel?: string;
  ctaHref?: string;
  imageUrl?: string;
}

export * from "./search";
