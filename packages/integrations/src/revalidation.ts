import { createLogger } from "@repo/utils";
import { STOREFRONT_CACHE_TAGS } from "@repo/config";

const logger = createLogger("integrations:revalidation");

export interface RevalidateStorefrontPayload {
  tags?: string[];
  paths?: string[];
  reason?: string;
}

/**
 * Triggers server-to-server cache invalidation on the independently deployed
 * client storefront (`POST ${STOREFRONT_URL}/api/revalidate`).
 */
export async function triggerStorefrontRevalidation(
  payload: RevalidateStorefrontPayload
): Promise<{ ok: boolean; status?: number; skipped?: boolean }> {
  const storefrontUrl = process.env.STOREFRONT_URL?.trim();
  const secret = process.env.REVALIDATION_SECRET?.trim();

  if (!storefrontUrl || !secret) {
    logger.warn("Storefront revalidation skipped: STOREFRONT_URL or REVALIDATION_SECRET missing", {
      hasStorefrontUrl: Boolean(storefrontUrl),
      hasSecret: Boolean(secret),
    });
    return { ok: false, skipped: true };
  }

  const endpoint = `${storefrontUrl.replace(/\/$/, "")}/api/revalidate`;
  const tags =
    payload.tags && payload.tags.length > 0
      ? payload.tags
      : [STOREFRONT_CACHE_TAGS.PRODUCTS, STOREFRONT_CACHE_TAGS.SETTINGS];

  for (let attempt = 1; attempt <= 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-revalidation-secret": secret,
        },
        body: JSON.stringify({
          tags,
          paths: payload.paths ?? ["/"],
          reason: payload.reason ?? "admin_mutation",
        }),
        signal: controller.signal,
      });

      if (res.ok) {
        logger.info("Storefront cache revalidated", { tags, paths: payload.paths, attempt });
        return { ok: true, status: res.status };
      }
      logger.warn("Storefront revalidation returned non-OK status", {
        status: res.status,
        attempt,
      });
    } catch (err) {
      logger.warn("Storefront revalidation request failed", {
        attempt,
        error: err instanceof Error ? err.message : "Unknown error",
      });
    } finally {
      clearTimeout(timer);
    }
  }

  return { ok: false };
}
