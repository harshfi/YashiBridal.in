import crypto from "node:crypto";
import { createLogger } from "@repo/utils";
import { STOREFRONT_CACHE_TAGS } from "@repo/config";

const logger = createLogger("integrations:revalidation");

export interface RevalidateStorefrontPayload {
  tags?: string[];
  paths?: string[];
  reason?: string;
}

export function signRevalidationPayload(
  rawBody: string,
  secret: string,
  timestamp = Date.now().toString()
): { timestamp: string; signature: string } {
  const digest = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");
  return { timestamp, signature: `sha256=${digest}` };
}

/**
 * Triggers HMAC-signed server-to-server cache invalidation on the independently
 * deployed AWS Amplify client storefront (`POST ${STOREFRONT_URL}/api/revalidate`).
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

  const rawBody = JSON.stringify({
    tags,
    paths: payload.paths ?? ["/"],
    reason: payload.reason ?? "admin_mutation",
  });

  const maxAttempts = 3;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const { timestamp, signature } = signRevalidationPayload(rawBody, secret);

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-revalidation-secret": secret,
          "x-revalidation-timestamp": timestamp,
          "x-revalidation-signature": signature,
        },
        body: rawBody,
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
      if (res.status >= 400 && res.status < 500) {
        return { ok: false, status: res.status };
      }
    } catch (err) {
      logger.warn("Storefront revalidation request failed", {
        attempt,
        error: err instanceof Error ? err.message : "Unknown error",
      });
    } finally {
      clearTimeout(timer);
    }

    if (attempt < maxAttempts) {
      await new Promise((r) => setTimeout(r, 150 * Math.pow(2, attempt - 1)));
    }
  }

  return { ok: false };
}
