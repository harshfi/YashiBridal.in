import { RESPONSIVE_IMAGE_WIDTHS } from "@repo/config";

export type StandardizedWidth = (typeof RESPONSIVE_IMAGE_WIDTHS)[number];

const VIDEO_EXT_RE = /\.(mp4|webm|mov)(?:$|\?)/i;

/**
 * Returns true if the asset URL or format represents a video rather than a still image.
 */
export function isVideoMedia(secureUrl: string, format?: string | null): boolean {
  if (format && /^(mp4|webm|mov)$/i.test(format.trim())) {
    return true;
  }
  return secureUrl.includes("/video/upload/") || VIDEO_EXT_RE.test(secureUrl);
}

/**
 * Generates standardized Cloudinary delivery URLs for videos (`vc_auto,q_auto`).
 */
export function buildCloudinaryVideoUrl(secureUrl: string): string {
  if (!secureUrl.includes("res.cloudinary.com") || !secureUrl.includes("/upload/")) {
    return secureUrl;
  }
  const [prefix, suffix] = secureUrl.split("/upload/");
  if (!prefix || !suffix) return secureUrl;
  if (suffix.startsWith("q_auto") || suffix.startsWith("vc_auto")) {
    return secureUrl;
  }
  return `${prefix}/upload/vc_auto,q_auto/${suffix}`;
}

/**
 * Derives a standardized Cloudinary JPG poster frame from a Cloudinary video URL.
 */
export function buildCloudinaryVideoPosterUrl(
  secureUrl: string,
  width: StandardizedWidth = 800
): string {
  if (!secureUrl.includes("res.cloudinary.com") || !secureUrl.includes("/upload/")) {
    return secureUrl;
  }
  const [prefix, rawSuffix] = secureUrl.split("/upload/");
  if (!prefix || !rawSuffix) return secureUrl;
  const jpgSuffix = rawSuffix.replace(VIDEO_EXT_RE, ".jpg");
  return `${prefix}/upload/so_1,f_auto,q_auto,w_${width},c_limit/${jpgSuffix}`;
}

/**
 * Generates standardized Cloudinary transformation URLs (`f_auto,q_auto,w_400|800|1200`)
 * to stay strictly within Cloudinary credit budgets without unlimited variant permutations.
 * For video URLs passed into image slots, safely emits a JPG poster frame transformation.
 */
export function buildCloudinaryUrl(
  secureUrl: string,
  width: StandardizedWidth = 800
): string {
  if (!secureUrl.includes("res.cloudinary.com") || !secureUrl.includes("/upload/")) {
    return secureUrl;
  }
  if (isVideoMedia(secureUrl)) {
    return buildCloudinaryVideoPosterUrl(secureUrl, width);
  }
  const [prefix, suffix] = secureUrl.split("/upload/");
  if (!prefix || !suffix) return secureUrl;
  // Avoid duplicating transforms if already inserted
  if (suffix.startsWith("f_auto,q_auto")) {
    return secureUrl;
  }
  return `${prefix}/upload/f_auto,q_auto,w_${width},c_limit/${suffix}`;
}
