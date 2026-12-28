"use client";

import React, { useState } from "react";
import { RefreshCw, Plus, CheckCircle2, Clock, AlertCircle } from "lucide-react";

interface TemplateRow {
  id: string;
  name: string;
  language: string;
  category: "MARKETING" | "UTILITY" | "AUTHENTICATION";
  approvalStatus: string;
  headerType: string;
  headerText: string | null;
  bodyText: string;
  footerText: string | null;
  variables: string[];
  lastSyncedAt: string | null;
}

export function TemplatesManager({ initialTemplates }: { initialTemplates: TemplateRow[] }) {
  const [templates, setTemplates] = useState<TemplateRow[]>(initialTemplates);
  const [syncing, setSyncing] = useState(false);
  const [selectedId, setSelectedId] = useState<string>(initialTemplates[0]?.id ?? "");
  const [notice, setNotice] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  const [name, setName] = useState("");
  const [language, setLanguage] = useState("en");
  const [category, setCategory] = useState<"MARKETING" | "UTILITY">("MARKETING");
  const [headerText, setHeaderText] = useState("");
  const [bodyText, setBodyText] = useState(
    "Hello {{1}}, explore our curated collection {{2}} at Yashi Bridal."
  );
  const [footerText, setFooterText] = useState("Reply STOP to unsubscribe.");

  const selected = templates.find((t) => t.id === selectedId) ?? templates[0];

  const handleSync = async () => {
    setSyncing(true);
    setNotice("");
    try {
      const res = await fetch("/api/templates/sync", { method: "POST" });
      if (res.ok) {
        const json = (await res.json()) as {
          isMock: boolean;
          count: number;
          templates: TemplateRow[];
        };
        setTemplates(json.templates);
        setNotice(
          json.isMock
            ? `Synchronized ${json.count} mock templates (live Meta credentials not configured).`
            : `Synchronized ${json.count} templates from Meta WhatsApp Business Account.`
        );
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice("");
    const res = await fetch("/api/templates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        language,
        category,
        headerType: headerText.trim() ? "TEXT" : "NONE",
        headerText: headerText.trim() || null,
        bodyText,
        footerText: footerText.trim() || null,
      }),
    });
    if (!res.ok) {
      const err = (await res.json()) as { error?: { message?: string } };
      setNotice(err.error?.message || "Failed to create template draft");
      return;
    }
    const listRes = await fetch("/api/templates");
    if (listRes.ok) {
      const json = (await listRes.json()) as { items: TemplateRow[] };
      setTemplates(json.items);
    }
    setShowCreate(false);
    setName("");
    setNotice("Template draft recorded with PENDING approval status.");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">WhatsApp Message Templates</h1>
          <p className="text-sm text-slate-500">
            Synchronize Meta-approved templates and preview variable layouts before campaign launch.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white"
          >
            <Plus className="w-3.5 h-3.5" /> New Draft
          </button>
          <button
            type="button"
            onClick={handleSync}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-[#2C1810] text-white disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
            {syncing ? "Syncing..." : "Sync from Meta"}
          </button>
        </div>
      </div>

      {notice ? (
        <div className="p-3 bg-slate-900 text-white text-xs rounded-lg">{notice}</div>
      ) : null}

      {showCreate ? (
        <form onSubmit={handleCreate} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold">Create Template Draft</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="template_name_snake_case"
              className="px-3 py-2 text-sm border rounded-lg"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as typeof category)}
              className="px-3 py-2 text-sm border rounded-lg"
            >
              <option value="MARKETING">MARKETING</option>
              <option value="UTILITY">UTILITY</option>
            </select>
            <input
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              placeholder="en"
              className="px-3 py-2 text-sm border rounded-lg"
            />
          </div>
          <input
            value={headerText}
            onChange={(e) => setHeaderText(e.target.value)}
            placeholder="Optional Header Text"
            className="w-full px-3 py-2 text-sm border rounded-lg"
          />
          <textarea
            required
            rows={3}
            value={bodyText}
            onChange={(e) => setBodyText(e.target.value)}
            className="w-full px-3 py-2 text-sm border rounded-lg"
          />
          <input
            value={footerText}
            onChange={(e) => setFooterText(e.target.value)}
            placeholder="Footer text (e.g. Reply STOP to opt out)"
            className="w-full px-3 py-2 text-sm border rounded-lg"
          />
          <button type="submit" className="px-4 py-2 text-xs bg-[#2C1810] text-white rounded-lg">
            Save Draft
          </button>
        </form>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {templates.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelectedId(t.id)}
              className={`w-full text-left p-4 flex items-center justify-between gap-3 hover:bg-slate-50 ${
                selected?.id === t.id ? "bg-amber-50/50" : ""
              }`}
            >
              <div>
                <p className="font-mono text-sm font-semibold text-slate-900">{t.name}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t.category} · {t.language} · Variables: {t.variables.length}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  t.approvalStatus === "APPROVED"
                    ? "bg-emerald-50 text-emerald-700"
                    : t.approvalStatus === "PENDING"
                      ? "bg-amber-50 text-amber-800"
                      : "bg-red-50 text-red-700"
                }`}
              >
                {t.approvalStatus === "APPROVED" ? (
                  <CheckCircle2 className="w-3 h-3" />
                ) : t.approvalStatus === "PENDING" ? (
                  <Clock className="w-3 h-3" />
                ) : (
                  <AlertCircle className="w-3 h-3" />
                )}
                {t.approvalStatus}
              </span>
            </button>
          ))}
        </div>

        {/* WhatsApp Style Preview */}
        <div className="lg:col-span-5">
          {selected ? (
            <div className="bg-[#ECE5DD] border border-slate-200 rounded-xl p-5 space-y-3">
              <p className="text-xs uppercase tracking-wider font-semibold text-slate-600">
                WhatsApp Message Preview
              </p>
              <div className="bg-white rounded-lg p-4 shadow-sm space-y-2 max-w-sm">
                {selected.headerType === "IMAGE" ? (
                  <div className="h-32 bg-[#F3EFE9] rounded flex items-center justify-center text-xs text-slate-500">
                    [Dynamic Header Image]
                  </div>
                ) : null}
                {selected.headerText ? (
                  <p className="text-sm font-semibold text-slate-900">{selected.headerText}</p>
                ) : null}
                <p className="text-sm text-slate-800 whitespace-pre-line">{selected.bodyText}</p>
                {selected.footerText ? (
                  <p className="text-[11px] text-slate-400 pt-1">{selected.footerText}</p>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
