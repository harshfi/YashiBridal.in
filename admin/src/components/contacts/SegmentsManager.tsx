"use client";

import React, { useState } from "react";
import { Plus, Users } from "lucide-react";

interface SegmentRow {
  id: string;
  name: string;
  description: string;
  rules: Record<string, unknown>;
  matchingCount: number;
}

interface TagOption {
  id: string;
  name: string;
}

export function SegmentsManager({
  initialSegments,
  tags,
}: {
  initialSegments: SegmentRow[];
  tags: TagOption[];
}) {
  const [segments, setSegments] = useState<SegmentRow[]>(initialSegments);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [source, setSource] = useState("");
  const [city, setCity] = useState("");
  const [previewCount, setPreviewCount] = useState<{
    totalCount: number;
    optedInEligibleCount: number;
  } | null>(null);

  const buildRules = () => ({
    consentStatuses: ["OPTED_IN"],
    excludeSuppressed: true,
    ...(selectedTags.length > 0 ? { tagIds: selectedTags } : {}),
    ...(source.trim() ? { sources: [source.trim()] } : {}),
    ...(city.trim() ? { cities: [city.trim()] } : {}),
  });

  const handlePreview = async () => {
    const res = await fetch("/api/segments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ previewOnly: true, rules: buildRules() }),
    });
    if (res.ok) {
      setPreviewCount(await res.json());
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/segments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        description,
        rules: buildRules(),
      }),
    });
    if (res.ok) {
      setName("");
      setDescription("");
      setSelectedTags([]);
      setSource("");
      setCity("");
      setPreviewCount(null);
      const listRes = await fetch("/api/segments");
      if (listRes.ok) {
        const json = (await listRes.json()) as { items: SegmentRow[] };
        setSegments(json.items);
      }
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Contact Segments</h1>
        <p className="text-sm text-slate-500">
          Save reusable dynamic audience segments evaluated server-side without loading 12,000 IDs
          into the browser.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <h2 className="text-sm font-semibold">Create Dynamic Segment</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Segment Name (e.g. Jaipur Bridal VIP)"
            className="px-3 py-2 text-sm border rounded-lg"
          />
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Internal description"
            className="px-3 py-2 text-sm border rounded-lg"
          />
          <input
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Filter by City (optional)"
            className="px-3 py-2 text-sm border rounded-lg"
          />
          <input
            value={source}
            onChange={(e) => setSource(e.target.value)}
            placeholder="Filter by Source (e.g. WEBSITE_SUBSCRIPTION)"
            className="px-3 py-2 text-sm border rounded-lg"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {tags.map((t) => {
            const active = selectedTags.includes(t.id);
            return (
              <button
                key={t.id}
                type="button"
                onClick={() =>
                  setSelectedTags((prev) =>
                    active ? prev.filter((id) => id !== t.id) : [...prev, t.id]
                  )
                }
                className={`px-3 py-1 rounded-full text-xs border ${
                  active
                    ? "bg-[#2C1810] text-white border-[#2C1810]"
                    : "bg-slate-50 text-slate-700"
                }`}
              >
                {t.name}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handlePreview}
            className="px-4 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            Calculate Server Count
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs bg-[#2C1810] text-white rounded-lg"
          >
            <Plus className="w-3.5 h-3.5" /> Save Segment
          </button>
          {previewCount ? (
            <span className="text-xs text-emerald-800 font-medium">
              Eligible Opted-In Contacts: {previewCount.optedInEligibleCount.toLocaleString("en-IN")}
            </span>
          ) : null}
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {segments.map((seg) => (
          <div key={seg.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">{seg.name}</h3>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#A67C52]">
                <Users className="w-3.5 h-3.5" /> {seg.matchingCount.toLocaleString("en-IN")}
              </span>
            </div>
            <p className="text-xs text-slate-500">{seg.description || "Dynamic opted-in segment"}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
