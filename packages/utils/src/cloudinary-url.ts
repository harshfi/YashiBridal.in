import { RESPONSIVE_IMAGE_WIDTHS } from "@repo/config";

export type StandardizedWidth = (typeof RESPONSIVE_IMAGE_WIDTHS)[number];

/**
 * Generates standardized Cloudinary transformation URLs (f_auto, q_auto, w_400|800|1200)
 * to stay strictly within Cloudinary credit budgets without unlimited variant permutations.
 */
export function buildCloudinaryUrl(
  secureUrl: string,
  width: StandardizedWidth = 800
): string {
  if (!secureUrl.includes("res.cloudinary.com") || !secureUrl.includes("/upload/")) {
    return secureUrl;
  }
  const [prefix, suffix] = secureUrl.split("/upload/");
  if (!prefix || !suffix) return secureUrl;
  // Avoid duplicating transforms if already inserted
  if (suffix.startsWith("f_auto,q_auto")) {
    return secureUrl;
  }
  return `${prefix}/upload/f_auto,q_auto,w_${width},c_limit/${suffix}`;
}
