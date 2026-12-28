"use client";

import React, { useState } from "react";
import { Check, Shield } from "lucide-react";
import { paiseToRupees, rupeesToPaise } from "@repo/utils";

interface SettingsData {
  whatsappEnquiryNumber: string;
  businessPhone: string;
  businessEmail: string;
  businessAddress: string;
  businessHours: string;
  defaultEnquiryTemplate: string;
  privacyNoticeContent: string;
  campaignTimezone: string;
  campaignConcurrency: number;
  campaignMaxBudgetPaise: number;
  campaignMaxRecipients: number;
  analyticsRetentionDays: number;
  messageRetentionDays: number;
  subscriptionEnabled: boolean;
}

export function SettingsForm({
  initialSettings,
  integrationsStatus,
}: {
  initialSettings: SettingsData;
  integrationsStatus: {
    whatsappMode: string;
    whatsappConfigured: boolean;
    graphApiVersion: string;
    cloudinaryConfigured: boolean;
  };
}) {
  const [form, setForm] = useState({
    ...initialSettings,
    campaignMaxBudgetRupees: String(paiseToRupees(initialSettings.campaignMaxBudgetPaise)),
  });
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice("");
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          settings: {
            whatsappEnquiryNumber: form.whatsappEnquiryNumber,
            businessPhone: form.businessPhone,
            businessEmail: form.businessEmail,
            businessAddress: form.businessAddress,
            businessHours: form.businessHours,
            defaultEnquiryTemplate: form.defaultEnquiryTemplate,
            privacyNoticeContent: form.privacyNoticeContent,
            campaignTimezone: form.campaignTimezone,
            campaignConcurrency: Number(form.campaignConcurrency),
            campaignMaxBudgetPaise: rupeesToPaise(Number(form.campaignMaxBudgetRupees)),
            campaignMaxRecipients: Number(form.campaignMaxRecipients),
            analyticsRetentionDays: Number(form.analyticsRetentionDays),
            messageRetentionDays: Number(form.messageRetentionDays),
            subscriptionEnabled: form.subscriptionEnabled,
          },
        }),
      });
      if (res.ok) {
        setNotice("Settings updated & storefront WhatsApp number refreshed.");
      } else {
        const json = (await res.json()) as { error?: { message?: string } };
        setNotice(json.error?.message || "Failed to update settings.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Store &amp; Platform Settings</h1>
          <p className="text-sm text-slate-500">
            Configure WhatsApp enquiry routing, campaign safety budgets, and retention policies.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#2C1810] text-white text-sm font-medium disabled:opacity-50"
        >
          <Check className="w-4 h-4" />
          {saving ? "Saving..." : "Save Settings"}
        </button>
      </div>

      {notice ? (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs rounded-lg">
          {notice}
        </div>
      ) : null}

      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap gap-6 items-center">
        <div className="flex items-center gap-2 text-xs">
          <Shield className="w-4 h-4 text-[#A67C52]" />
          <span className="font-semibold">WhatsApp Cloud API:</span>
          <span className="px-2 py-0.5 rounded bg-slate-100 font-mono">
            {integrationsStatus.whatsappMode.toUpperCase()} ({integrationsStatus.graphApiVersion})
          </span>
        </div>
        <div className="text-xs">
          <span className="font-semibold">Cloudinary:</span>{" "}
          <span
            className={`px-2 py-0.5 rounded ${
              integrationsStatus.cloudinaryConfigured
                ? "bg-emerald-50 text-emerald-700"
                : "bg-amber-50 text-amber-800"
            }`}
          >
            {integrationsStatus.cloudinaryConfigured ? "Connected" : "Env Credentials Pending"}
          </span>
        </div>
        <span className="text-xs text-slate-500">
          Secrets remain exclusively in server environment variables.
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">Business &amp; WhatsApp Enquiries</h2>
          <div>
            <label className="block text-xs font-medium mb-1">
              WhatsApp Enquiry Number (with + country code) *
            </label>
            <input
              required
              value={form.whatsappEnquiryNumber}
              onChange={(e) => setForm({ ...form, whatsappEnquiryNumber: e.target.value })}
              className="w-full px-3 py-2 text-sm border rounded-lg"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Business Phone</label>
              <input
                value={form.businessPhone}
                onChange={(e) => setForm({ ...form, businessPhone: e.target.value })}
                className="w-full px-3 py-2 text-sm border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Business Email</label>
              <input
                type="email"
                value={form.businessEmail}
                onChange={(e) => setForm({ ...form, businessEmail: e.target.value })}
                className="w-full px-3 py-2 text-sm border rounded-lg"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Business Address</label>
            <input
              value={form.businessAddress}
              onChange={(e) => setForm({ ...form, businessAddress: e.target.value })}
              className="w-full px-3 py-2 text-sm border rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Business Hours</label>
            <input
              value={form.businessHours}
              onChange={(e) => setForm({ ...form, businessHours: e.target.value })}
              className="w-full px-3 py-2 text-sm border rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Default Product Enquiry Intro</label>
            <input
              value={form.defaultEnquiryTemplate}
              onChange={(e) => setForm({ ...form, defaultEnquiryTemplate: e.target.value })}
              className="w-full px-3 py-2 text-sm border rounded-lg"
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">Campaign Guardrails &amp; Retention</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Campaign Display Timezone</label>
              <input
                value={form.campaignTimezone}
                onChange={(e) => setForm({ ...form, campaignTimezone: e.target.value })}
                className="w-full px-3 py-2 text-sm border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Worker Concurrency</label>
              <input
                type="number"
                min={1}
                max={20}
                value={form.campaignConcurrency}
                onChange={(e) =>
                  setForm({ ...form, campaignConcurrency: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Max Campaign Budget (₹)</label>
              <input
                type="number"
                value={form.campaignMaxBudgetRupees}
                onChange={(e) => setForm({ ...form, campaignMaxBudgetRupees: e.target.value })}
                className="w-full px-3 py-2 text-sm border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Max Recipients / Campaign</label>
              <input
                type="number"
                value={form.campaignMaxRecipients}
                onChange={(e) =>
                  setForm({ ...form, campaignMaxRecipients: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Analytics Retention (days)</label>
              <input
                type="number"
                value={form.analyticsRetentionDays}
                onChange={(e) =>
                  setForm({ ...form, analyticsRetentionDays: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Message Retention (days)</label>
              <input
                type="number"
                value={form.messageRetentionDays}
                onChange={(e) =>
                  setForm({ ...form, messageRetentionDays: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm border rounded-lg"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-sm pt-2">
            <input
              type="checkbox"
              checked={form.subscriptionEnabled}
              onChange={(e) => setForm({ ...form, subscriptionEnabled: e.target.checked })}
            />
            Enable Storefront Opt-In WhatsApp Subscription Form (/privacy)
          </label>
        </div>
      </div>
    </form>
  );
}
