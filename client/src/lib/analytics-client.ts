export function trackAnalyticsClient(payload: {
  eventType:
    | "PRODUCT_VIEW"
    | "CATEGORY_VIEW"
    | "COLLECTION_VIEW"
    | "SEARCH"
    | "PRODUCT_SHARE"
    | "WHATSAPP_ORDER_CLICK"
    | "WHATSAPP_SUPPORT_CLICK"
    | "CAMPAIGN_REFERRAL";
  productId?: string | null;
  categoryId?: string | null;
  collectionId?: string | null;
  campaignId?: string | null;
  searchQuery?: string | null;
  searchResultCount?: number | null;
  searchEngine?: string | null;
  path?: string;
}) {
  if (typeof window === "undefined") return;
  try {
    const params = new URLSearchParams(window.location.search);
    const body = JSON.stringify({
      ...payload,
      path: payload.path ?? window.location.pathname,
      utmSource: params.get("utm_source"),
      utmCampaign: params.get("utm_campaign"),
    });
    if (navigator.sendBeacon) {
      navigator.sendBeacon(
        "/api/analytics/event",
        new Blob([body], { type: "application/json" })
      );
    } else {
      void fetch("/api/analytics/event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      });
    }
  } catch {
    // Analytics failures must never block browsing or WhatsApp navigation
  }
}
