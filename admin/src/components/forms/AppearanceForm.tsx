"use client";

import React, { useState } from "react";
import { Check } from "lucide-react";

interface SectionItem {
  id: string;
  sectionType: string;
  title: string;
  subtitle: string;
  isVisible: boolean;
  displayOrder: number;
}

interface AppearanceSettings {
  brandName: string;
  brandTagline: string;
  primaryColor: string;
  accentColor: string;
  announcementBarText: string;
  announcementBarEnabled: boolean;
  heroHeadline: string;
  heroDescription: string;
  heroImageUrl: string | null;
  heroModelUrl: string | null;
  heroCtaLabel: string;
  heroSecondaryCtaLabel: string;
  aboutContent: string;
}

export function AppearanceForm({
  initialSettings,
  initialSections,
  storefrontUrl,
}: {
  initialSettings: AppearanceSettings;
  initialSections: SectionItem[];
  storefrontUrl: string;
}) {
  const [settings, setSettings] = useState(initialSettings);
  const [sections, setSections] = useState(initialSections);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState("");

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice("");
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          settings: {
            brandName: settings.brandName,
            brandTagline: settings.brandTagline,
            primaryColor: settings.primaryColor,
            accentColor: settings.accentColor,
            announcementBarText: settings.announcementBarText,
            announcementBarEnabled: settings.announcementBarEnabled,
            heroHeadline: settings.heroHeadline,
            heroDescription: settings.heroDescription,
            heroImageUrl: settings.heroImageUrl || "",
            heroModelUrl: settings.heroModelUrl || "",
            heroCtaLabel: settings.heroCtaLabel,
            heroSecondaryCtaLabel: settings.heroSecondaryCtaLabel,
            aboutContent: settings.aboutContent,
          },
          sections: sections.map((s, idx) => ({
            id: s.id,
            isVisible: s.isVisible,
            displayOrder: Number(s.displayOrder ?? idx + 1),
            title: s.title,
            subtitle: s.subtitle,
          })),
        }),
      });
      if (res.ok) {
        setSavedNotice("Appearance saved and storefront cache invalidated.");
      } else {
        const json = (await res.json()) as { error?: { message?: string } };
        setSavedNotice(json.error?.message || "Failed to save appearance.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Storefront Appearance</h1>
          <p className="text-sm text-slate-500">
            Configure brand identity, colors, hero copy, and homepage section ordering without
            redeploying.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <a
            href={storefrontUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white"
          >
            Preview Storefront
          </a>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#2C1810] text-white text-sm font-medium disabled:opacity-50"
          >
            <Check className="w-4 h-4" />
            {saving ? "Saving..." : "Publish Appearance"}
          </button>
        </div>
      </div>

      {savedNotice ? (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs rounded-lg">
          {savedNotice}
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">Brand &amp; Palette</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Brand Name</label>
              <input
                value={settings.brandName}
                onChange={(e) => setSettings({ ...settings, brandName: e.target.value })}
                className="w-full px-3 py-2 text-sm border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Brand Tagline</label>
              <input
                value={settings.brandTagline}
                onChange={(e) => setSettings({ ...settings, brandTagline: e.target.value })}
                className="w-full px-3 py-2 text-sm border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Primary Color (Hex)</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={settings.primaryColor}
                  onChange={(e) => setSettings({ ...settings, primaryColor: e.target.value })}
                  className="h-9 w-12 border rounded"
                />
                <input
                  value={settings.primaryColor}
                  onChange={(e) => setSettings({ ...settings, primaryColor: e.target.value })}
                  className="flex-1 px-3 py-2 text-sm border rounded-lg"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Accent Color (Hex)</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={settings.accentColor}
                  onChange={(e) => setSettings({ ...settings, accentColor: e.target.value })}
                  className="h-9 w-12 border rounded"
                />
                <input
                  value={settings.accentColor}
                  onChange={(e) => setSettings({ ...settings, accentColor: e.target.value })}
                  className="flex-1 px-3 py-2 text-sm border rounded-lg"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 space-y-2">
            <label className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={settings.announcementBarEnabled}
                onChange={(e) =>
                  setSettings({ ...settings, announcementBarEnabled: e.target.checked })
                }
              />
              Show Announcement Bar
            </label>
            <input
              value={settings.announcementBarText}
              onChange={(e) => setSettings({ ...settings, announcementBarText: e.target.value })}
              className="w-full px-3 py-2 text-sm border rounded-lg"
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">Hero Content &amp; Media</h2>
          <div>
            <label className="block text-xs font-medium mb-1">Hero Headline</label>
            <input
              value={settings.heroHeadline}
              onChange={(e) => setSettings({ ...settings, heroHeadline: e.target.value })}
              className="w-full px-3 py-2 text-sm border rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Hero Description</label>
            <textarea
              rows={3}
              value={settings.heroDescription}
              onChange={(e) => setSettings({ ...settings, heroDescription: e.target.value })}
              className="w-full px-3 py-2 text-sm border rounded-lg"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Primary CTA Label</label>
              <input
                value={settings.heroCtaLabel}
                onChange={(e) => setSettings({ ...settings, heroCtaLabel: e.target.value })}
                className="w-full px-3 py-2 text-sm border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Secondary CTA Label</label>
              <input
                value={settings.heroSecondaryCtaLabel}
                onChange={(e) =>
                  setSettings({ ...settings, heroSecondaryCtaLabel: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border rounded-lg"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Hero 3D Model (.glb path)</label>
            <input
              value={settings.heroModelUrl ?? ""}
              onChange={(e) => setSettings({ ...settings, heroModelUrl: e.target.value })}
              className="w-full px-3 py-2 text-sm border rounded-lg"
            />
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">Homepage Sections</h2>
        <div className="divide-y divide-slate-100">
          {sections.map((sec, idx) => (
            <div key={sec.id} className="py-3 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <div className="sm:col-span-3 flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={sec.isVisible}
                  onChange={(e) =>
                    setSections((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, isVisible: e.target.checked } : x))
                    )
                  }
                />
                <span className="text-xs font-mono text-slate-600">{sec.sectionType}</span>
              </div>
              <div className="sm:col-span-4">
                <input
                  value={sec.title}
                  onChange={(e) =>
                    setSections((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x))
                    )
                  }
                  className="w-full px-2.5 py-1.5 text-sm border rounded"
                />
              </div>
              <div className="sm:col-span-4">
                <input
                  value={sec.subtitle}
                  onChange={(e) =>
                    setSections((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, subtitle: e.target.value } : x))
                    )
                  }
                  className="w-full px-2.5 py-1.5 text-xs border rounded"
                />
              </div>
              <div className="sm:col-span-1">
                <input
                  type="number"
                  value={sec.displayOrder}
                  onChange={(e) =>
                    setSections((prev) =>
                      prev.map((x, i) =>
                        i === idx ? { ...x, displayOrder: Number(e.target.value) } : x
                      )
                    )
                  }
                  className="w-full px-2 py-1.5 text-xs border rounded text-center"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}
