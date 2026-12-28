"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { formatINR } from "@repo/utils";
import {
  CheckCircle2,
  AlertTriangle,
  Send,
  Rocket,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";

interface ApprovedTemplate {
  id: string;
  name: string;
  language: string;
  category: "MARKETING" | "UTILITY" | "AUTHENTICATION";
  headerType: string;
  headerText: string | null;
  bodyText: string;
  footerText: string | null;
  variables: string[];
}

interface TagOption {
  id: string;
  name: string;
}

interface SegmentOption {
  id: string;
  name: string;
  matchingCount: number;
}

interface ValidationResult {
  summary: {
    totalMatched: number;
    eligibleCount: number;
    duplicateExcluded: number;
    invalidPhoneExcluded: number;
    optedOutExcluded: number;
    suppressedExcluded: number;
    missingConsentExcluded: number;
  };
  costEstimate: {
    eligibleCount: number;
    templateCategory: string;
    estimatedTotalInrPaise: number;
    estimatedDurationMinutes: number;
    disclaimer: string;
  };
}

export function CampaignWizard({
  templates,
  tags,
  segments,
  defaultTimezone,
  maxBudgetPaise,
}: {
  templates: ApprovedTemplate[];
  tags: TagOption[];
  segments: SegmentOption[];
  defaultTimezone: string;
  maxBudgetPaise: number;
}) {
  const router = useRouter();
  const [step, setStep] = useState(1);

  // Step 1: Info & Template
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [purpose, setPurpose] = useState("COLLECTION_LAUNCH");
  const [templateId, setTemplateId] = useState(templates[0]?.id ?? "");

  // Step 2: Audience
  const [audienceMode, setAudienceMode] = useState<
    "ALL_OPTED_IN" | "TAGS" | "SEGMENTS"
  >("ALL_OPTED_IN");
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [selectedSegmentIds, setSelectedSegmentIds] = useState<string[]>([]);
  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [validating, setValidating] = useState(false);

  // Step 3: Personalization
  const selectedTemplate = templates.find((t) => t.id === templateId) ?? templates[0];
  const [varMappings, setVarMappings] = useState<
    Record<string, { source: "CONTACT_NAME" | "STATIC" | "OFFER_TEXT"; staticValue: string }>
  >({
    "1": { source: "CONTACT_NAME", staticValue: "Valued Guest" },
    "2": { source: "STATIC", staticValue: "Royal Zardozi 2026" },
  });
  const [headerMediaUrl, setHeaderMediaUrl] = useState("");

  // Step 4: Scheduling
  const [scheduleMode, setScheduleMode] = useState<"NOW" | "LATER">("NOW");
  const [scheduledLocal, setScheduledLocal] = useState("");

  // Step 5: Review, Test Send, Dry Run, Launch
  const [testPhone, setTestPhone] = useState("+919800000000");
  const [testResult, setTestResult] = useState("");
  const [dryRun, setDryRun] = useState(true);
  const [confirmLaunch, setConfirmLaunch] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const buildAudienceConfig = () => ({
    mode: audienceMode,
    ...(audienceMode === "TAGS" ? { tagIds: selectedTagIds } : {}),
    ...(audienceMode === "SEGMENTS" ? { segmentIds: selectedSegmentIds } : {}),
  });

  const runAudienceValidation = async () => {
    setValidating(true);
    setError("");
    try {
      const res = await fetch("/api/campaigns/preview/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audienceConfig: buildAudienceConfig(),
          templateCategory: selectedTemplate?.category ?? "MARKETING",
        }),
      });
      if (res.ok) {
        setValidation(await res.json());
      }
    } finally {
      setValidating(false);
    }
  };

  const renderPreviewBody = () => {
    if (!selectedTemplate) return "";
    let txt = selectedTemplate.bodyText;
    for (const v of selectedTemplate.variables) {
      const map = varMappings[v];
      const sample =
        map?.source === "CONTACT_NAME" ? "Aaradhya Sharma" : map?.staticValue || `{{${v}}}`;
      txt = txt.replaceAll(`{{${v}}}`, sample);
    }
    return txt;
  };

  const createDraftCampaign = async (): Promise<string | null> => {
    if (!selectedTemplate) {
      setError("No approved WhatsApp template selected.");
      return null;
    }
    const mappingsArray = selectedTemplate.variables.map((v) => ({
      variableKey: v,
      source: varMappings[v]?.source ?? "STATIC",
      staticValue: varMappings[v]?.staticValue ?? "",
      fallbackValue: "Guest",
    }));

    const res = await fetch("/api/campaigns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        description,
        purpose,
        templateId: selectedTemplate.id,
        audienceConfig: buildAudienceConfig(),
        variableMappings: mappingsArray,
        headerMediaUrl: headerMediaUrl.trim() || null,
        scheduledAt:
          scheduleMode === "LATER" && scheduledLocal
            ? new Date(scheduledLocal).toISOString()
            : null,
        timezone: defaultTimezone,
        dryRun,
      }),
    });

    const json = (await res.json()) as { item?: { id: string }; error?: { message?: string } };
    if (!res.ok || !json.item) {
      setError(json.error?.message || "Failed to create campaign");
      return null;
    }
    return json.item.id;
  };

  const handleTestSend = async () => {
    setError("");
    setTestResult("");
    const id = await createDraftCampaign();
    if (!id) return;
    const res = await fetch(`/api/campaigns/${id}/test`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ testPhone, sampleContactName: "Test Stylist" }),
    });
    const json = (await res.json()) as { ok?: boolean; isMock?: boolean; errorMessage?: string };
    setTestResult(
      json.ok
        ? `Test message dispatched (${json.isMock ? "DEV MOCK MODE" : "LIVE CLOUD API"}). Draft ID: ${id}`
        : `Test send failed: ${json.errorMessage || "Check number"}`
    );
  };

  const handleLaunch = async () => {
    if (!confirmLaunch) {
      setError("Please check the explicit launch confirmation box.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const id = await createDraftCampaign();
      if (!id) return;

      if (scheduleMode === "LATER" && scheduledLocal) {
        router.push(`/campaigns/${id}`);
        return;
      }

      const res = await fetch(`/api/campaigns/${id}/launch`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-idempotency-key": `launch_${id}_${Date.now()}`,
        },
        body: JSON.stringify({ confirmLaunch: true, dryRun }),
      });
      if (!res.ok) {
        const json = (await res.json()) as { error?: { message?: string } };
        setError(json.error?.message || "Launch failed");
        return;
      }
      router.push(`/campaigns/${id}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Create WhatsApp Campaign</h1>
        <p className="text-sm text-slate-500">
          5-step guided workflow supporting 12,000+ eligible contacts via durable PostgreSQL queue.
        </p>
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-5 gap-2 text-xs">
        {["1. Info", "2. Audience", "3. Personalize", "4. Schedule", "5. Review"].map(
          (label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(idx + 1)}
              className={`py-2.5 px-3 rounded-lg border font-medium text-center ${
                step === idx + 1
                  ? "bg-[#2C1810] text-white border-[#2C1810]"
                  : step > idx + 1
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                    : "bg-white text-slate-500 border-slate-200"
              }`}
            >
              {label}
            </button>
          )
        )}
      </div>

      {error ? (
        <div role="alert" className="p-3 bg-red-50 border border-red-200 text-xs text-red-700 rounded-lg">
          {error}
        </div>
      ) : null}

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        {step === 1 ? (
          <div className="space-y-4">
            <h2 className="font-semibold text-slate-900">Step 1 — Campaign Information &amp; Template</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Campaign Name *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Bridal Couture Autumn Launch"
                  className="w-full px-3 py-2 text-sm border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Purpose</label>
                <input
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className="w-full px-3 py-2 text-sm border rounded-lg"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Internal Description</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 text-sm border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Approved Meta Template *</label>
              <select
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
                className="w-full px-3 py-2 text-sm border rounded-lg"
              >
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.category} · {t.language})
                  </option>
                ))}
              </select>
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-4">
            <h2 className="font-semibold text-slate-900">Step 2 — Audience Selection &amp; Consent Filter</h2>
            <div className="flex flex-wrap gap-2">
              {(["ALL_OPTED_IN", "TAGS", "SEGMENTS"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setAudienceMode(m)}
                  className={`px-3.5 py-2 text-xs rounded-lg border ${
                    audienceMode === m
                      ? "bg-[#2C1810] text-white border-[#2C1810]"
                      : "bg-slate-50 text-slate-700"
                  }`}
                >
                  {m === "ALL_OPTED_IN"
                    ? "All Eligible Opted-In Contacts"
                    : m === "TAGS"
                      ? "Filter by Tags"
                      : "Saved Segments"}
                </button>
              ))}
            </div>

            {audienceMode === "TAGS" ? (
              <div className="flex flex-wrap gap-2">
                {tags.map((t) => {
                  const active = selectedTagIds.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() =>
                        setSelectedTagIds((prev) =>
                          active ? prev.filter((id) => id !== t.id) : [...prev, t.id]
                        )
                      }
                      className={`px-3 py-1 text-xs rounded-full border ${
                        active ? "bg-[#A67C52] text-white" : "bg-white"
                      }`}
                    >
                      {t.name}
                    </button>
                  );
                })}
              </div>
            ) : null}

            {audienceMode === "SEGMENTS" ? (
              <div className="space-y-2">
                {segments.map((s) => {
                  const active = selectedSegmentIds.includes(s.id);
                  return (
                    <label key={s.id} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={active}
                        onChange={(e) =>
                          setSelectedSegmentIds((prev) =>
                            e.target.checked
                              ? [...prev, s.id]
                              : prev.filter((id) => id !== s.id)
                          )
                        }
                      />
                      <span>
                        {s.name} ({s.matchingCount.toLocaleString("en-IN")} contacts)
                      </span>
                    </label>
                  );
                })}
              </div>
            ) : null}

            <button
              type="button"
              onClick={runAudienceValidation}
              disabled={validating}
              className="px-4 py-2 text-xs bg-[#2C1810] text-white rounded-lg"
            >
              {validating ? "Validating on Server..." : "Validate Eligible Audience & Cost"}
            </button>

            {validation ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-lg text-xs">
                <div>
                  <span className="text-slate-500 block">Total Matched</span>
                  <strong className="text-base">{validation.summary.totalMatched.toLocaleString("en-IN")}</strong>
                </div>
                <div>
                  <span className="text-emerald-700 block">Eligible Opted-In</span>
                  <strong className="text-base text-emerald-800">
                    {validation.summary.eligibleCount.toLocaleString("en-IN")}
                  </strong>
                </div>
                <div>
                  <span className="text-red-700 block">Opted-Out Excluded</span>
                  <strong className="text-base text-red-700">
                    {validation.summary.optedOutExcluded.toLocaleString("en-IN")}
                  </strong>
                </div>
                <div>
                  <span className="text-red-700 block">Suppressed Excluded</span>
                  <strong>{validation.summary.suppressedExcluded}</strong>
                </div>
                <div>
                  <span className="text-amber-700 block">Missing Consent Excluded</span>
                  <strong>{validation.summary.missingConsentExcluded}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Estimated Cost</span>
                  <strong className="text-base">
                    {formatINR(validation.costEstimate.estimatedTotalInrPaise)}
                  </strong>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {step === 3 ? (
          <div className="space-y-4">
            <h2 className="font-semibold text-slate-900">Step 3 — Message Personalization</h2>
            {selectedTemplate?.variables.map((v) => (
              <div key={v} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                <span className="text-xs font-mono font-semibold">Variable {`{{${v}}}`}</span>
                <select
                  value={varMappings[v]?.source ?? "STATIC"}
                  onChange={(e) =>
                    setVarMappings((prev) => ({
                      ...prev,
                      [v]: {
                        source: e.target.value as "CONTACT_NAME" | "STATIC" | "OFFER_TEXT",
                        staticValue: prev[v]?.staticValue ?? "",
                      },
                    }))
                  }
                  className="px-3 py-2 text-xs border rounded-lg"
                >
                  <option value="CONTACT_NAME">Contact Name</option>
                  <option value="STATIC">Static / Product / Collection Value</option>
                  <option value="OFFER_TEXT">Offer Text</option>
                </select>
                <input
                  value={varMappings[v]?.staticValue ?? ""}
                  onChange={(e) =>
                    setVarMappings((prev) => ({
                      ...prev,
                      [v]: {
                        source: prev[v]?.source ?? "STATIC",
                        staticValue: e.target.value,
                      },
                    }))
                  }
                  placeholder="Value or fallback"
                  className="px-3 py-2 text-xs border rounded-lg"
                />
              </div>
            ))}
            {selectedTemplate?.headerType === "IMAGE" ? (
              <div>
                <label className="block text-xs font-medium mb-1">Header Image HTTPS URL</label>
                <input
                  value={headerMediaUrl}
                  onChange={(e) => setHeaderMediaUrl(e.target.value)}
                  placeholder="https://res.cloudinary.com/..."
                  className="w-full px-3 py-2 text-sm border rounded-lg"
                />
              </div>
            ) : null}
            <div className="bg-[#ECE5DD] p-4 rounded-lg">
              <p className="text-[11px] uppercase text-slate-600 font-semibold mb-2">
                Representative Preview
              </p>
              <div className="bg-white p-3 rounded text-sm text-slate-800 max-w-md whitespace-pre-line">
                {renderPreviewBody()}
              </div>
            </div>
          </div>
        ) : null}

        {step === 4 ? (
          <div className="space-y-4">
            <h2 className="font-semibold text-slate-900">Step 4 — Scheduling ({defaultTimezone})</h2>
            <div className="flex gap-4 text-sm">
              <label className="inline-flex items-center gap-2">
                <input
                  type="radio"
                  checked={scheduleMode === "NOW"}
                  onChange={() => setScheduleMode("NOW")}
                />
                Queue Immediately
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="radio"
                  checked={scheduleMode === "LATER"}
                  onChange={() => setScheduleMode("LATER")}
                />
                Schedule for Later (Stored in UTC)
              </label>
            </div>
            {scheduleMode === "LATER" ? (
              <input
                type="datetime-local"
                value={scheduledLocal}
                onChange={(e) => setScheduledLocal(e.target.value)}
                className="px-3 py-2 text-sm border rounded-lg"
              />
            ) : null}
          </div>
        ) : null}

        {step === 5 ? (
          <div className="space-y-5">
            <h2 className="font-semibold text-slate-900">Step 5 — Campaign Review &amp; Guardrails</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-slate-50 p-4 rounded-lg">
              <p>
                <strong>Campaign:</strong> {name || "Untitled"}
              </p>
              <p>
                <strong>Template:</strong> {selectedTemplate?.name} ({selectedTemplate?.category})
              </p>
              <p>
                <strong>Eligible Recipients:</strong>{" "}
                {validation ? validation.summary.eligibleCount.toLocaleString("en-IN") : "Run Step 2 validation"}
              </p>
              <p>
                <strong>Estimated Cost:</strong>{" "}
                {validation
                  ? formatINR(validation.costEstimate.estimatedTotalInrPaise)
                  : "Calculated on save"}{" "}
                (Cap: {formatINR(maxBudgetPaise)})
              </p>
            </div>

            {validation ? (
              <div className="flex items-start gap-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 p-3 rounded-lg">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{validation.costEstimate.disclaimer}</span>
              </div>
            ) : null}

            <div className="border-t pt-4 space-y-2">
              <p className="text-xs font-semibold uppercase text-slate-600">
                Authorized Test Send
              </p>
              <div className="flex gap-2">
                <input
                  value={testPhone}
                  onChange={(e) => setTestPhone(e.target.value)}
                  className="px-3 py-2 text-xs border rounded-lg w-56"
                />
                <button
                  type="button"
                  onClick={handleTestSend}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <Send className="w-3.5 h-3.5" /> Send Test
                </button>
              </div>
              {testResult ? <p className="text-xs text-emerald-700">{testResult}</p> : null}
            </div>

            <div className="border-t pt-4 space-y-3">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={dryRun}
                  onChange={(e) => setDryRun(e.target.checked)}
                />
                <span>
                  <strong>Dry-Run Mode</strong> (validates queue &amp; snapshots audience without
                  sending real WhatsApp messages)
                </span>
              </label>

              <label className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={confirmLaunch}
                  onChange={(e) => setConfirmLaunch(e.target.checked)}
                />
                <span>
                  I confirm the audience consent eligibility, template approval, and estimated
                  campaign budget above.
                </span>
              </label>
            </div>
          </div>
        ) : null}

        <div className="flex justify-between pt-4 border-t">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs border rounded-lg disabled:opacity-40"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back
          </button>

          {step < 5 ? (
            <button
              type="button"
              onClick={() => {
                if (step === 1 && !name.trim()) {
                  setError("Enter a campaign name before continuing.");
                  return;
                }
                setError("");
                if (step === 2 && !validation) {
                  void runAudienceValidation();
                }
                setStep((s) => Math.min(5, s + 1));
              }}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs bg-[#2C1810] text-white rounded-lg"
            >
              Continue <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleLaunch}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium bg-[#2C1810] text-white rounded-lg disabled:opacity-50"
            >
              {dryRun ? <CheckCircle2 className="w-4 h-4" /> : <Rocket className="w-4 h-4" />}
              {submitting
                ? "Launching..."
                : dryRun
                  ? "Launch Dry-Run Campaign"
                  : scheduleMode === "LATER"
                    ? "Schedule Campaign"
                    : "Launch Campaign"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
