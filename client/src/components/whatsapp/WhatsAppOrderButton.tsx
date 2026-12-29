"use client";

import React from "react";
import { MessageCircle } from "lucide-react";
import {
  buildProductEnquiryMessage,
  safeCreateWhatsAppLink,
} from "@repo/utils";
import { trackAnalyticsClient } from "@/lib/analytics-client";

interface WhatsAppOrderButtonProps {
  whatsappNumber: string;
  productId: string;
  productName: string;
  productSlug: string;
  productCode?: string | null;
  variantLabel?: string | null;
  quantity: number;
  unitPricePaise: number;
  productImageUrl?: string | null;
  introTemplate?: string;
  mode?: "order" | "question";
  className?: string;
}

export function WhatsAppOrderButton({
  whatsappNumber,
  productId,
  productName,
  productSlug,
  productCode,
  variantLabel,
  quantity,
  unitPricePaise,
  productImageUrl,
  introTemplate,
  mode = "order",
  className = "",
}: WhatsAppOrderButtonProps) {
  const baseUrl =
    typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const productUrl = `${baseUrl}/products/${productSlug}`;
  const trimmedPhoto = productImageUrl?.trim();
  const resolvedPhotoUrl = trimmedPhoto
    ? trimmedPhoto.startsWith("http")
      ? trimmedPhoto
      : `${baseUrl}${trimmedPhoto.startsWith("/") ? "" : "/"}${trimmedPhoto}`
    : null;

  const message =
    mode === "question"
      ? `Hello! I have a question about ${productName}${variantLabel ? ` (${variantLabel})` : ""}.\n\nProduct Link:\n${productUrl}${resolvedPhotoUrl ? `\n\nProduct Photo:\n${resolvedPhotoUrl}` : ""}`
      : buildProductEnquiryMessage({
          intro: introTemplate,
          productName,
          productCode,
          variantLabel,
          quantity,
          unitPricePaise,
          productUrl,
          productImageUrl: resolvedPhotoUrl,
        });

  const href = safeCreateWhatsAppLink(whatsappNumber, message);

  if (!href) {
    return (
      <span className="inline-flex items-center justify-center px-5 py-3.5 text-sm bg-[#E7E1D8] text-[#57534E]">
        WhatsApp number pending configuration
      </span>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => {
        trackAnalyticsClient({
          eventType:
            mode === "order" ? "WHATSAPP_ORDER_CLICK" : "WHATSAPP_SUPPORT_CLICK",
          productId,
        });
      }}
      className={`inline-flex items-center justify-center gap-2.5 font-medium transition-all active:scale-[0.99] ${className}`}
    >
      <MessageCircle className="w-4 h-4 shrink-0" />
      <span>{mode === "order" ? "Order on WhatsApp" : "Ask a Question"}</span>
    </a>
  );
}
