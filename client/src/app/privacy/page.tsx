import React from "react";
import type { Metadata } from "next";
import { getCachedStoreSettings } from "@/lib/storefront";
import { SubscribeForm } from "@/components/whatsapp/SubscribeForm";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Privacy & WhatsApp Consent",
  description: "Privacy disclosures and optional WhatsApp marketing consent preferences.",
};

export default async function PrivacyPage() {
  const settings = await getCachedStoreSettings();

  return (
    <div className="max-w-[920px] mx-auto px-4 sm:px-6 lg:px-10 py-14 sm:py-20 space-y-10">
      <header className="space-y-3">
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--brand-accent)] font-semibold">
          Transparency & Consent
        </p>
        <h1 className="font-editorial text-4xl sm:text-5xl font-medium text-[#1C1917]">
          Privacy & WhatsApp Marketing Policy
        </h1>
      </header>

      <div className="bg-white border border-[#E7E1D8] p-6 sm:p-8 space-y-4 text-sm text-[#44403C] leading-relaxed">
        <p className="whitespace-pre-line">{settings.privacyNoticeContent}</p>
        <div className="pt-4 border-t border-[#E7E1D8] text-xs text-[#78716C] space-y-1">
          <p>
            <strong>Analytics Disclosure:</strong> We record aggregate product views, searches,
            and WhatsApp enquiry link clicks to understand catalogue interest. Clicking &ldquo;Order on
            WhatsApp&rdquo; does not create an account, place an automated order, or subscribe you to
            promotional broadcasts.
          </p>
          <p>
            <strong>Privacy Requests:</strong> Contact {settings.businessEmail} or{" "}
            {settings.businessPhone} to request deletion or opt-out of stored contact preferences.
          </p>
        </div>
      </div>

      {settings.subscriptionEnabled ? <SubscribeForm brandName={settings.brandName} /> : null}
    </div>
  );
}
