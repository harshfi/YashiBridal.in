import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  buildProductEnquiryMessage,
  buildSafeCsv,
  canTransitionCampaignStatus,
  createWhatsAppLink,
  estimateCampaignCost,
  formatINR,
  normalizePhoneE164,
  sanitizeCsvCell,
  shouldAdvanceRecipientWebhookStatus,
  stripDangerousFormulaPrefix,
} from "@repo/utils";
import {
  classifyMetaError,
  verifyMetaWebhookSignature,
} from "@repo/integrations/whatsapp";
import { hasAdminPermission } from "@repo/auth";
import { decideRetry } from "@repo/campaign-worker";
import { createProductSchema, publicSubscribeSchema } from "@repo/validators";

describe("WhatsApp link & enquiry builder", () => {
  it("normalizes Indian phone numbers and generates URL-encoded wa.me links", () => {
    const msg = buildProductEnquiryMessage({
      productName: "Maharani Crimson Lehenga",
      productCode: "YB-BL-001",
      variantLabel: "Crimson — Bespoke",
      quantity: 2,
      unitPricePaise: 149900,
      productUrl: "https://example.com/products/maharani",
    });

    const link = createWhatsAppLink("+91 98000-00000", msg);
    expect(link.startsWith("https://wa.me/919800000000?text=")).toBe(true);
    const decoded = decodeURIComponent(link.split("?text=")[1]!);
    expect(decoded).toContain("Quantity: 2");
    expect(decoded).toContain("Unit Price: ₹1,499");
    expect(decoded).toContain("Indicative Total: ₹2,998");
  });
});

describe("Phone E.164 normalization", () => {
  it("normalizes 10-digit Indian numbers to +91", () => {
    const res = normalizePhoneE164("9876543210", "IN");
    expect(res.valid).toBe(true);
    expect(res.e164).toBe("+919876543210");
    expect(res.country).toBe("IN");
  });

  it("rejects malformed short numbers", () => {
    const res = normalizePhoneE164("12345", "IN");
    expect(res.valid).toBe(false);
    expect(res.e164).toBeNull();
  });
});

describe("Currency formatting & campaign cost estimation", () => {
  it("formats paise as INR", () => {
    expect(formatINR(149900)).toBe("₹1,499");
    expect(formatINR(14500000)).toBe("₹1,45,000");
  });

  it("estimates campaign cost for 12,000 Indian marketing recipients", () => {
    const est = estimateCampaignCost({
      countryCounts: [{ country: "IN", count: 12000 }],
      templateCategory: "MARKETING",
    });
    expect(est.isEstimate).toBe(true);
    expect(est.eligibleCount).toBe(12000);
    expect(est.estimatedTotalInrPaise).toBe(12000 * 86);
  });
});

describe("CSV formula injection neutralization", () => {
  it("escapes dangerous formula prefixes on export and strips on import", () => {
    expect(sanitizeCsvCell("=CMD|'/C calc'!A0")).toBe("'=CMD|'/C calc'!A0");
    expect(sanitizeCsvCell("+919800000000")).toBe("'+919800000000");
    expect(stripDangerousFormulaPrefix("=HYPERLINK(\"http://evil\")")).toBe(
      "HYPERLINK(\"http://evil\")"
    );
    const csv = buildSafeCsv(["Name", "Note"], [["Asha", "=1+1"]]);
    expect(csv).toContain("'=1+1");
  });
});

describe("Campaign & recipient state machines + retries", () => {
  it("enforces valid campaign state transitions", () => {
    expect(canTransitionCampaignStatus("DRAFT", "RUNNING")).toBe(true);
    expect(canTransitionCampaignStatus("COMPLETED", "RUNNING")).toBe(false);
    expect(canTransitionCampaignStatus("PAUSED", "RUNNING")).toBe(true);
  });

  it("prevents out-of-order webhooks from regressing delivery status", () => {
    expect(shouldAdvanceRecipientWebhookStatus("READ", "DELIVERED")).toBe(false);
    expect(shouldAdvanceRecipientWebhookStatus("DELIVERED", "SENT")).toBe(false);
    expect(shouldAdvanceRecipientWebhookStatus("SENT", "DELIVERED")).toBe(true);
    expect(shouldAdvanceRecipientWebhookStatus("SKIPPED", "READ")).toBe(false);
  });

  it("classifies Meta errors and retry behavior safely", () => {
    expect(classifyMetaError(429, 130429)).toBe("RATE_LIMITED");
    expect(classifyMetaError(400, 131026)).toBe("PERMANENT");
    expect(classifyMetaError(503)).toBe("TRANSIENT");

    const timeoutDecision = decideRetry({
      errorCategory: "AMBIGUOUS_TIMEOUT",
      attemptCount: 1,
      maxAttempts: 3,
    });
    expect(timeoutDecision.shouldRetry).toBe(false);
    expect(timeoutDecision.terminalStatus).toBe("UNKNOWN");

    const rateDecision = decideRetry({
      errorCategory: "RATE_LIMITED",
      attemptCount: 1,
      maxAttempts: 3,
      retryAfterSeconds: 2,
    });
    expect(rateDecision.shouldRetry).toBe(true);
    expect(rateDecision.terminalStatus).toBe("RETRY_SCHEDULED");
  });
});

describe("Webhook signature & RBAC authorization", () => {
  it("verifies valid X-Hub-Signature-256 and rejects tampered payloads", () => {
    const secret = "test-app-secret";
    const body = JSON.stringify({ entry: [{ id: "123" }] });
    const sig =
      "sha256=" + crypto.createHmac("sha256", secret).update(body).digest("hex");

    expect(verifyMetaWebhookSignature(body, sig, secret)).toBe(true);
    expect(verifyMetaWebhookSignature(body + "tamper", sig, secret)).toBe(false);
    expect(verifyMetaWebhookSignature(body, "sha256=invalid", secret)).toBe(false);
  });

  it("enforces admin RBAC permissions", () => {
    expect(hasAdminPermission("SUPER_ADMIN", ["CAMPAIGN_MANAGER"])).toBe(true);
    expect(hasAdminPermission("CATALOG_MANAGER", ["CAMPAIGN_MANAGER"])).toBe(false);
    expect(hasAdminPermission("CAMPAIGN_MANAGER", ["CAMPAIGN_MANAGER"])).toBe(true);
  });

  it("validates product & explicit consent schemas", () => {
    expect(() =>
      publicSubscribeSchema.parse({
        name: "Asha",
        phone: "9876543210",
        explicitConsent: false,
      })
    ).toThrow();

    const parsedProd = createProductSchema.parse({
      name: "Silk Saree",
      slug: "Silk Saree!",
      shortDescription: "Handwoven pure silk saree",
      fullDescription: "Handwoven pure Katan silk Banarasi saree crafted in Varanasi.",
      basePricePaise: 5400000,
      categoryId: "cat_1",
      variants: [{ name: "Vermilion" }],
    });
    expect(parsedProd.slug).toBe("silk-saree");
  });
});
