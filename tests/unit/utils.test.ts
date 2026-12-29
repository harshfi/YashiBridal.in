import { describe, expect, it, vi } from "vitest";
import {
  buildCloudinaryShareJpgUrl,
  buildCloudinaryUrl,
  buildCloudinaryVideoPosterUrl,
  buildCloudinaryVideoUrl,
  buildProductEnquiryMessage,
  buildSafeCsv,
  canTransitionCampaignStatus,
  createLogger,
  createWhatsAppLink,
  estimateCampaignCost,
  formatINR,
  isValidWhatsAppBusinessNumber,
  isVideoMedia,
  normalizePhoneE164,
  paiseToRupees,
  rupeesToPaise,
  safeCreateWhatsAppLink,
  sanitizeCsvCell,
  shouldAdvanceRecipientWebhookStatus,
  slugify,
  stripDangerousFormulaPrefix,
} from "@repo/utils";

describe("@repo/utils: slugify", () => {
  it("normalizes mixed case, spaces, punctuation, and apostrophes into clean slugs", () => {
    expect(slugify("Maharani's Zardozi Lehenga!! ")).toBe("maharanis-zardozi-lehenga");
    expect(slugify("  ---Banarasi Silk & Pearls---  ")).toBe("banarasi-silk-pearls");
    expect(slugify("Royal ’26 Bridal Edit")).toBe("royal-26-bridal-edit");
  });
});

describe("@repo/utils: currency formatting and conversion", () => {
  it("formats whole and fractional paise using Indian numbering system", () => {
    expect(formatINR(149900)).toBe("₹1,499");
    expect(formatINR(14500000)).toBe("₹1,45,000");
    expect(formatINR(86)).toBe("₹0.86");
    expect(formatINR(0)).toBe("₹0");
  });

  it("converts accurately between paise and rupees", () => {
    expect(paiseToRupees(149950)).toBe(1499.5);
    expect(rupeesToPaise(1499.5)).toBe(149950);
    expect(rupeesToPaise(0.86)).toBe(86);
  });
});

describe("@repo/utils: phone normalization & validation", () => {
  it("normalizes 10-digit Indian mobile numbers and formatted strings to E.164", () => {
    const plain = normalizePhoneE164("9876543210", "IN");
    expect(plain).toEqual({
      valid: true,
      e164: "+919876543210",
      country: "IN",
      nationalNumber: "9876543210",
    });

    const formatted = normalizePhoneE164("+91 (98765) 432-10", "IN");
    expect(formatted.valid).toBe(true);
    expect(formatted.e164).toBe("+919876543210");
  });

  it("handles valid international numbers and rejects blank/malformed numbers", () => {
    const us = normalizePhoneE164("+14155552671", "IN");
    expect(us.valid).toBe(true);
    expect(us.e164).toBe("+14155552671");

    expect(normalizePhoneE164("   ", "IN").valid).toBe(false);
    expect(normalizePhoneE164("1234", "IN").valid).toBe(false);
  });

  it("validates WhatsApp business numbers strictly with leading country code +", () => {
    expect(isValidWhatsAppBusinessNumber("+919876543210")).toBe(true);
    expect(isValidWhatsAppBusinessNumber("919876543210")).toBe(false);
    expect(isValidWhatsAppBusinessNumber("+91123")).toBe(false);
  });
});

describe("@repo/utils: WhatsApp enquiry & wa.me links", () => {
  it("builds valid wa.me links and throws on invalid numbers", () => {
    expect(createWhatsAppLink("+91 98000-11111", "Hello!")).toBe(
      "https://wa.me/919800011111?text=Hello!"
    );
    expect(() => createWhatsAppLink("123", "Hello!")).toThrow(
      "Configured WhatsApp business number is invalid"
    );
  });

  it("returns null safely in safeCreateWhatsAppLink when digits are too short", () => {
    expect(safeCreateWhatsAppLink("999", "Hi")).toBeNull();
    expect(safeCreateWhatsAppLink("919876543210", "Hi")).toBe(
      "https://wa.me/919876543210?text=Hi"
    );
  });

  it("clamps quantity >= 1, omits optional SKU/variant when empty, and emits single clean link with optional custom label", () => {
    const defaultMsg = buildProductEnquiryMessage({
      intro: "Custom Atelier Greeting",
      productName: "Noor Gown",
      quantity: 0,
      unitPricePaise: 9200000,
      productUrl: "https://example.com/products/noor",
    });

    expect(defaultMsg).toContain("Custom Atelier Greeting");
    expect(defaultMsg).toContain("Quantity: 1");
    expect(defaultMsg).toContain("Indicative Total: ₹92,000");
    expect(defaultMsg).toContain("Product Link:\nhttps://example.com/products/noor");
    expect(defaultMsg).not.toContain("Product Code:");
    expect(defaultMsg).not.toContain("Selected Option:");

    const photoMsg = buildProductEnquiryMessage({
      productName: "Noor Gown",
      quantity: 1,
      unitPricePaise: 9200000,
      productUrl: "https://res.cloudinary.com/demo/image/upload/f_jpg,q_auto,w_800,h_1000,c_fill,g_auto/v1/noor.jpg",
      linkLabel: "Product Photo",
    });
    expect(photoMsg).toContain("Product Photo:\nhttps://res.cloudinary.com/demo/image/upload/f_jpg");
    expect(photoMsg).not.toContain("Product Link:");
  });
});

describe("@repo/utils: Cloudinary transforms & video detection", () => {
  const sampleImg =
    "https://res.cloudinary.com/demo/image/upload/v1700000000/bridal/lehenga.jpg";
  const sampleVideo =
    "https://res.cloudinary.com/demo/video/upload/v1700000000/bridal/walk.mp4";

  it("detects videos by extension or Cloudinary /video/upload/ path", () => {
    expect(isVideoMedia(sampleVideo)).toBe(true);
    expect(isVideoMedia("https://cdn.example.com/clip.webm")).toBe(true);
    expect(isVideoMedia("https://cdn.example.com/asset", "mov")).toBe(true);
    expect(isVideoMedia(sampleImg, "jpg")).toBe(false);
  });

  it("emits standardized limit, 4:5, and 1:1 crop transformations cleanly", () => {
    expect(buildCloudinaryUrl(sampleImg, 800)).toBe(
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_800,c_limit/v1700000000/bridal/lehenga.jpg"
    );
    expect(buildCloudinaryUrl(sampleImg, 800, "4:5")).toBe(
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_800,h_1000,c_fill,g_auto/v1700000000/bridal/lehenga.jpg"
    );
    expect(buildCloudinaryUrl(sampleImg, 400, "1:1")).toBe(
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_400,h_400,c_fill,g_auto/v1700000000/bridal/lehenga.jpg"
    );
  });

  it("is idempotent on pre-transformed URLs and leaves non-Cloudinary URLs untouched", () => {
    const pre = buildCloudinaryUrl(sampleImg, 400, "4:5");
    expect(buildCloudinaryUrl(pre, 1200)).toBe(pre);
    expect(buildCloudinaryUrl("/images/hero-bridal-atelier.svg", 800)).toBe(
      "/images/hero-bridal-atelier.svg"
    );
  });

  it("builds optimized Cloudinary video URLs, JPG poster frames, and explicit share JPG URLs", () => {
    expect(buildCloudinaryVideoUrl(sampleVideo)).toBe(
      "https://res.cloudinary.com/demo/video/upload/vc_auto,q_auto/v1700000000/bridal/walk.mp4"
    );
    const poster = buildCloudinaryVideoPosterUrl(sampleVideo, 800);
    expect(poster).toBe(
      "https://res.cloudinary.com/demo/video/upload/so_1,f_auto,q_auto,w_800,c_limit/v1700000000/bridal/walk.jpg"
    );
    expect(buildCloudinaryUrl(sampleVideo, 800)).toBe(poster);
    expect(buildCloudinaryShareJpgUrl(buildCloudinaryUrl(sampleImg, 800, "4:5"), 800)).toBe(
      "https://res.cloudinary.com/demo/image/upload/f_jpg,q_auto,w_800,h_1000,c_fill,g_auto/v1700000000/bridal/lehenga.jpg"
    );
  });
});

describe("@repo/utils: CSV safety, cost estimation & campaign state machine", () => {
  it("neutralizes all spreadsheet formula prefixes and quotes special characters", () => {
    for (const prefix of ["=", "+", "-", "@", "\t"]) {
      expect(sanitizeCsvCell(`${prefix}EXEC`).startsWith(`'${prefix}`)).toBe(true);
    }
    expect(sanitizeCsvCell("\rEXEC")).toBe("\"'\rEXEC\"");
    expect(sanitizeCsvCell('Silk, "Zari"')).toBe('"Silk, ""Zari"""');
    expect(sanitizeCsvCell(null)).toBe("");
    expect(stripDangerousFormulaPrefix("  @SUM(A1:A2) ")).toBe("SUM(A1:A2)");
    expect(buildSafeCsv(["Name"], [["Meera"]])).toBe("Name\r\nMeera");
  });

  it("calculates mixed domestic + international cost breakdown", () => {
    const est = estimateCampaignCost({
      countryCounts: [
        { country: "IN", count: 100 },
        { country: "AE", count: 10 },
      ],
      templateCategory: "UTILITY",
      ratePerSecond: 10,
    });
    expect(est.eligibleCount).toBe(110);
    expect(est.countryBreakdown).toHaveLength(2);
    expect(est.estimatedDurationMinutes).toBe(1);
    expect(est.isEstimate).toBe(true);
  });

  it("enforces every terminal & non-terminal campaign state transition rule", () => {
    expect(canTransitionCampaignStatus("DRAFT", "QUEUED")).toBe(true);
    expect(canTransitionCampaignStatus("DRAFT", "SCHEDULED")).toBe(true);
    expect(canTransitionCampaignStatus("SCHEDULED", "CANCELLED")).toBe(true);
    expect(canTransitionCampaignStatus("RUNNING", "PAUSED")).toBe(true);
    expect(canTransitionCampaignStatus("CANCELLED", "RUNNING")).toBe(false);
    expect(canTransitionCampaignStatus("FAILED", "PAUSED")).toBe(false);
  });

  it("blocks webhook failure regression once DELIVERED or READ", () => {
    expect(shouldAdvanceRecipientWebhookStatus("DELIVERED", "FAILED")).toBe(false);
    expect(shouldAdvanceRecipientWebhookStatus("READ", "FAILED")).toBe(false);
    expect(shouldAdvanceRecipientWebhookStatus("SUBMITTED", "FAILED")).toBe(true);
    expect(shouldAdvanceRecipientWebhookStatus("CANCELLED", "DELIVERED")).toBe(false);
  });

  it("redacts sensitive metadata keys recursively in logger output", () => {
    const spy = vi.spyOn(console, "info").mockImplementation(() => {});
    const log = createLogger("test-scope");
    log.info("Audit", {
      accessToken: "secret_123",
      nested: { whatsappAppSecret: "abc", okField: "visible" },
    });
    expect(spy).toHaveBeenCalledTimes(1);
    const parsed = JSON.parse(spy.mock.calls[0]![0] as string) as {
      meta: { accessToken: string; nested: { whatsappAppSecret: string; okField: string } };
    };
    expect(parsed.meta.accessToken).toBe("[REDACTED]");
    expect(parsed.meta.nested.whatsappAppSecret).toBe("[REDACTED]");
    expect(parsed.meta.nested.okField).toBe("visible");
    spy.mockRestore();
  });
});
