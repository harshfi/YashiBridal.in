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
 * Generates an explicit JPEG Cloudinary transformation URL (`f_jpg,q_auto,w_...,c_fill,g_auto`)
 * for WhatsApp/OpenGraph link previews and direct image downloads/sharing.
 */
export function buildCloudinaryShareJpgUrl(
  secureUrl: string,
  width: StandardizedWidth = 800
): string {
  if (!secureUrl.includes("res.cloudinary.com") || !secureUrl.includes("/upload/")) {
    return secureUrl;
  }
  const sourceUrl = isVideoMedia(secureUrl)
    ? buildCloudinaryVideoPosterUrl(secureUrl, width)
    : secureUrl;
  const [prefix, suffix] = sourceUrl.split("/upload/");
  if (!prefix || !suffix) return sourceUrl;

  const height = Math.round(width * 1.25);
  const cleanSuffix = suffix.replace(
    /^(?:so_1,)?f_(?:auto|jpg),q_auto,w_\d+(?:,h_\d+,c_fill,g_auto|,c_limit)\//,
    ""
  );
  return `${prefix}/upload/f_jpg,q_auto,w_${width},h_${height},c_fill,g_auto/${cleanSuffix}`;
}

export type CloudinaryAspectMode = "limit" | "4:5" | "1:1";

/**
 * Generates standardized Cloudinary transformation URLs (`f_auto,q_auto,w_400|800|1200`)
 * to stay strictly within Cloudinary credit budgets without unlimited variant permutations.
 * Uses optional standardized aspect smart-cropping (`4:5` or `1:1` with `c_fill,g_auto`)
 * so portrait cards and thumbnails never suffer extreme crop distortion.
 */
export function buildCloudinaryUrl(
  secureUrl: string,
  width: StandardizedWidth = 800,
  aspect: CloudinaryAspectMode = "limit"
): string {
  if (!secureUrl.includes("res.cloudinary.com") || !secureUrl.includes("/upload/")) {
    return secureUrl;
  }
  if (isVideoMedia(secureUrl)) {
    return buildCloudinaryVideoPosterUrl(secureUrl, width);
  }
  const [prefix, suffix] = secureUrl.split("/upload/");
  if (!prefix || !suffix) return secureUrl;
  if (
    suffix.startsWith("f_auto,q_auto") ||
    suffix.startsWith("so_1,f_auto,q_auto")
  ) {
    return secureUrl;
  }

  if (aspect === "4:5") {
    const height = Math.round(width * 1.25);
    return `${prefix}/upload/f_auto,q_auto,w_${width},h_${height},c_fill,g_auto/${suffix}`;
  }
  if (aspect === "1:1") {
    return `${prefix}/upload/f_auto,q_auto,w_${width},h_${width},c_fill,g_auto/${suffix}`;
  }

  return `${prefix}/upload/f_auto,q_auto,w_${width},c_limit/${suffix}`;
}
