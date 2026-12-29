import { formatINR } from "./currency";
import { isValidWhatsAppBusinessNumber } from "./phone";

export interface ProductEnquiryPayload {
  intro?: string;
  productName: string;
  productCode?: string | null;
  variantLabel?: string | null;
  quantity: number;
  unitPricePaise: number;
  productUrl: string;
  productImageUrl?: string | null;
}

export function createWhatsAppLink(phoneNumber: string, message: string): string {
  const normalizedNumber = phoneNumber.replace(/\D/g, "");
  if (!normalizedNumber || normalizedNumber.length < 8) {
    throw new Error("Configured WhatsApp business number is invalid");
  }
  return `https://wa.me/${normalizedNumber}?text=${encodeURIComponent(message)}`;
}

export function safeCreateWhatsAppLink(
  phoneNumber: string,
  message: string
): string | null {
  if (!isValidWhatsAppBusinessNumber(phoneNumber)) {
    // Allow digits-only fallback only if length >= 10 when country code already included
    const digits = phoneNumber.replace(/\D/g, "");
    if (digits.length < 10) return null;
    return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
  }
  return createWhatsAppLink(phoneNumber, message);
}

export function buildProductEnquiryMessage(input: ProductEnquiryPayload): string {
  const safeQuantity = Math.max(1, Math.floor(input.quantity));
  const indicativeTotal = input.unitPricePaise * safeQuantity;
  const lines: string[] = [
    input.intro?.trim() || "Hello! I am interested in ordering this product.",
    "",
    `Product: ${input.productName}`,
  ];

  if (input.productCode) {
    lines.push(`Product Code: ${input.productCode}`);
  }
  if (input.variantLabel) {
    lines.push(`Selected Option: ${input.variantLabel}`);
  }

  lines.push(`Quantity: ${safeQuantity}`);
  lines.push(`Unit Price: ${formatINR(input.unitPricePaise)}`);
  lines.push(`Indicative Total: ${formatINR(indicativeTotal)}`);
  lines.push("");
  lines.push("Product Link:");
  lines.push(input.productUrl);
  if (input.productImageUrl?.trim()) {
    lines.push("");
    lines.push("Product Photo:");
    lines.push(input.productImageUrl.trim());
  }
  lines.push("");
  lines.push("Please confirm availability, final price and delivery details.");

  return lines.join("\n");
}
