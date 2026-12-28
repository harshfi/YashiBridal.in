import type { TemplateCategory } from "@repo/types";

export const DESIGN_SYSTEM = {
  colors: {
    canvas: "#FAF8F5",
    surface: "#FFFFFF",
    surfaceMuted: "#F3EFE9",
    ink: "#1C1917",
    inkMuted: "#57534E",
    inkSubtle: "#78716C",
    primary: "#2C1810",
    accent: "#A67C52",
    accentHover: "#8E6640",
    border: "#E7E1D8",
    success: "#1F6F50",
    warning: "#B45309",
    danger: "#991B1B",
  },
  typography: {
    displayFont: "'Cormorant Garamond', Georgia, serif",
    sansFont: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
    scale: {
      hero: "clamp(2.5rem, 5vw, 4.75rem)",
      h1: "clamp(2rem, 3.6vw, 3.25rem)",
      h2: "clamp(1.5rem, 2.5vw, 2.25rem)",
      h3: "1.25rem",
      body: "1rem",
      small: "0.875rem",
      caption: "0.75rem",
    },
  },
  spacing: {
    sectionY: "clamp(4rem, 7vw, 7rem)",
    containerMax: "1360px",
    gridGap: "1.5rem",
  },
  breakpoints: {
    sm: 640,
    md: 768,
    lg: 1024,
    xl: 1280,
    "2xl": 1536,
  },
  radii: {
    none: "0px",
    sm: "2px",
    md: "6px",
    lg: "12px",
    pill: "9999px",
  },
  shadows: {
    subtle: "0 1px 3px rgba(28, 25, 23, 0.06)",
    elevated: "0 12px 32px -8px rgba(28, 25, 23, 0.10)",
    floating: "0 20px 50px -12px rgba(28, 25, 23, 0.16)",
  },
  motion: {
    durationFast: 0.18,
    durationBase: 0.35,
    durationSlow: 0.65,
    easeEditorial: [0.22, 1, 0.36, 1] as const,
    easeStandard: [0.4, 0, 0.2, 1] as const,
  },
} as const;

export const RESPONSIVE_IMAGE_WIDTHS = [400, 800, 1200] as const;

/**
 * Estimated per-delivered-message INR paise rates for Meta WhatsApp Cloud API (India).
 * Always presented as estimates; actual provider billing depends on Meta's live rate card
 * and entry-point windows.
 */
export const INDIA_ESTIMATED_RATES_PAISE: Record<TemplateCategory, number> = {
  MARKETING: 86, // ~₹0.8631
  UTILITY: 12, // ~₹0.1150
  AUTHENTICATION: 12, // ~₹0.1150
};

export const INTERNATIONAL_FALLBACK_RATE_PAISE = 450;

export const DEFAULT_STORE_SETTINGS = {
  brandName: "Yashi Bridal",
  brandTagline: "Handcrafted Bridal Couture & Trousseau Atelier",
  primaryColor: "#2C1810",
  accentColor: "#A67C52",
  announcementBarText:
    "New Bridal Couture 2026 Collection — Direct Atelier Enquiries on WhatsApp",
  announcementBarEnabled: true,
  heroHeadline: "Heirloom Craftsmanship for Modern Celebrations",
  heroDescription:
    "Explore hand-embroidered bridal lehengas, Banarasi silks, and curated trousseau ensembles. Select your preferred piece and connect directly with our stylists on WhatsApp.",
  heroCtaLabel: "Explore Catalogue",
  heroSecondaryCtaLabel: "Enquire on WhatsApp",
  whatsappEnquiryNumber: "+919800000000", // Development placeholder — replace in Admin Settings
  businessPhone: "+91 98000 00000",
  businessEmail: "atelier@yashibridal.example.com",
  businessAddress:
    "Atelier Address Pending Configuration (Example: Johari Bazaar, Jaipur, Rajasthan 302003)",
  businessHours: "Tue – Sun: 11:00 AM – 8:00 PM IST",
  defaultEnquiryTemplate:
    "Hello! I am interested in ordering this product.",
  campaignTimezone: "Asia/Kolkata",
  campaignConcurrency: 5,
  campaignDailyBudgetPaise: 1500000, // ₹15,000 default safety cap
  campaignMaxBudgetPaise: 1500000,
  campaignMaxRecipients: 25000,
  contactImportMaxRows: 25000,
  analyticsRetentionDays: 180,
  messageRetentionDays: 365,
  subscriptionEnabled: true,
  aboutContent:
    "Yashi Bridal is a boutique Indian couture studio dedicated to handwoven textiles, zardozi artistry, and personalized bridal consultations. Please review and customize this brand story in Admin Appearance & Settings before launch.",
  privacyNoticeContent:
    "This privacy summary is a configurable template requiring business-owner legal review before production launch. We collect strictly minimal browsing event metrics (without storing personal data) and explicit opt-in WhatsApp contact records solely for requested product enquiries and promotional updates you consent to receive. You may reply STOP or UNSUBSCRIBE on WhatsApp at any time.",
} as const;

export const OPT_OUT_KEYWORDS = [
  "STOP",
  "UNSUBSCRIBE",
  "CANCEL PROMOTIONS",
  "OPTOUT",
  "OPT OUT",
  "STOP PROMO",
  "रोकें",
  "बंद करें",
] as const;

export const STOREFRONT_CACHE_TAGS = {
  PRODUCTS: "storefront:products",
  CATEGORIES: "storefront:categories",
  COLLECTIONS: "storefront:collections",
  SETTINGS: "storefront:settings",
  HOMEPAGE: "storefront:homepage",
} as const;
