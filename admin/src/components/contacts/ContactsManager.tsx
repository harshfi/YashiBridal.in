"use client";

import React, { useState } from "react";
import { Upload, Download, Plus, Tag, Ban, CheckCircle2, X } from "lucide-react";

interface ContactRow {
  id: string;
  name: string;
  normalizedPhone: string;
  email: string | null;
  country: string;
  city: string | null;
  source: string;
  consentStatus: "UNKNOWN" | "OPTED_IN" | "OPTED_OUT";
  isSuppressed: boolean;
  tags: Array<{ tag: { id: string; name: string } }>;
}

interface TagOption {
  id: string;
  name: string;
  _count: { assignments: number };
}

export function ContactsManager({
  initialContacts,
  initialTotal,
  tags,
}: {
  initialContacts: ContactRow[];
  initialTotal: number;
  tags: TagOption[];
}) {
  const [contacts, setContacts] = useState<ContactRow[]>(initialContacts);
  const [total, setTotal] = useState(initialTotal);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [consentFilter, setConsentFilter] = useState("");
  const [tagFilter, setTagFilter] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkTagName, setBulkTagName] = useState("");

  // Add Contact modal
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newCity, setNewCity] = useState("");
  const [newConsent, setNewConsent] = useState<"UNKNOWN" | "OPTED_IN" | "OPTED_OUT">("UNKNOWN");
  const [newEvidence, setNewEvidence] = useState("");

  // Import modal
  const [importOpen, setImportOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [nameCol, setNameCol] = useState("name");
  const [phoneCol, setPhoneCol] = useState("phone");
  const [emailCol, setEmailCol] = useState("email");
  const [tagsCol, setTagsCol] = useState("tags");
  const [duplicateStrategy, setDuplicateStrategy] = useState<"SKIP" | "UPDATE_NON_CONSENT">("SKIP");
  const [markOptedIn, setMarkOptedIn] = useState(false);
  const [consentEvidenceRef, setConsentEvidenceRef] = useState("");
  const [importing, setImporting] = useState(false);
  const [importSummary, setImportSummary] = useState<{
    id: string;
    totalRows: number;
    createdCount: number;
    updatedCount: number;
    duplicateCount: number;
    invalidCount: number;
    skippedOptOutCount: number;
    errorReportCsv?: string | null;
  } | null>(null);

  const [notice, setNotice] = useState("");

  const fetchContacts = async (
    nextPage = page,
    q = search,
    c = consentFilter,
    t = tagFilter
  ) => {
    const params = new URLSearchParams({
      page: String(nextPage),
      pageSize: "25",
    });
    if (q) params.set("search", q);
    if (c) params.set("consentStatus", c);
    if (t) params.set("tagId", t);
    const res = await fetch(`/api/contacts?${params.toString()}`);
    if (res.ok) {
      const json = (await res.json()) as { items: ContactRow[]; total: number; page: number };
      setContacts(json.items);
      setTotal(json.total);
      setPage(json.page);
    }
  };

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice("");
    const res = await fetch("/api/contacts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newName,
        phone: newPhone,
        city: newCity || null,
        consentStatus: newConsent,
        consentSource: newConsent === "OPTED_IN" ? "ADMIN_MANUAL" : null,
        consentEvidenceRef: newEvidence || null,
      }),
    });
    if (!res.ok) {
      const err = (await res.json()) as { error?: { message?: string } };
      setNotice(err.error?.message || "Failed to create contact");
      return;
    }
    setAddOpen(false);
    setNewName("");
    setNewPhone("");
    setNewCity("");
    setNewEvidence("");
    await fetchContacts(1);
  };

  const handleBulkTag = async () => {
    if (selectedIds.length === 0 || !bulkTagName.trim()) return;
    const res = await fetch("/api/contacts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contactIds: selectedIds, tagName: bulkTagName }),
    });
    if (res.ok) {
      setBulkTagName("");
      setSelectedIds([]);
      await fetchContacts();
      setNotice("Assigned tag to selected contacts.");
    }
  };

  const handleToggleConsent = async (
    contact: ContactRow,
    nextStatus: "OPTED_IN" | "OPTED_OUT"
  ) => {
    const res = await fetch(`/api/contacts/${contact.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        consentStatus: nextStatus,
        consentSource: "ADMIN_REVIEW",
        consentEvidenceRef: `admin-${Date.now()}`,
      }),
    });
    if (res.ok) {
      await fetchContacts();
    }
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importFile) return;
    setImporting(true);
    setImportSummary(null);
    setNotice("");

    try {
      const fd = new FormData();
      fd.append("file", importFile);
      fd.append("nameColumn", nameCol);
      fd.append("phoneColumn", phoneCol);
      fd.append("emailColumn", emailCol);
      fd.append("tagsColumn", tagsCol);
      fd.append("duplicateStrategy", duplicateStrategy);
      fd.append("markConsentOptedIn", String(markOptedIn));
      fd.append("consentEvidenceRef", consentEvidenceRef);

      const res = await fetch("/api/contacts/import", {
        method: "POST",
        body: fd,
      });

      const json = (await res.json()) as {
        importSummary?: typeof importSummary;
        error?: { message?: string };
      };
      if (!res.ok) {
        setNotice(json.error?.message || "Import failed");
        return;
      }
      setImportSummary(json.importSummary ?? null);
      await fetchContacts(1);
    } finally {
      setImporting(false);
    }
  };

  const downloadSampleCsv = () => {
    const csv = [
      "name,phone,email,city,tags",
      "Customer One,+919800000001,customer1@example.invalid,Jaipur,retail",
      "Customer Two,+919800000002,,Delhi,wholesale;Bridal VIP",
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sample-contacts.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Contacts ({total.toLocaleString("en-IN")})
          </h1>
          <p className="text-sm text-slate-500">
            Server-paginated E.164 directory with explicit WhatsApp consent &amp; suppression checks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/api/contacts/export"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </a>
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white"
          >
            <Upload className="w-3.5 h-3.5" /> Bulk Import (CSV / XLSX)
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-[#2C1810] text-white"
          >
            <Plus className="w-3.5 h-3.5" /> Add Contact
          </button>
        </div>
      </div>

      {notice ? (
        <div className="p-3 bg-slate-900 text-white text-xs rounded-lg">{notice}</div>
      ) : null}

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap gap-3 items-center justify-between">
        <div className="flex flex-wrap gap-3 items-center">
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              void fetchContacts(1, e.target.value, consentFilter, tagFilter);
            }}
            placeholder="Search name, +91 phone, email, city..."
            className="px-3 py-2 text-sm border rounded-lg w-64"
          />
          <select
            value={consentFilter}
            onChange={(e) => {
              setConsentFilter(e.target.value);
              void fetchContacts(1, search, e.target.value, tagFilter);
            }}
            className="px-3 py-2 text-sm border rounded-lg"
          >
            <option value="">All Consent States</option>
            <option value="OPTED_IN">Opted-In</option>
            <option value="OPTED_OUT">Opted-Out</option>
            <option value="UNKNOWN">Unknown</option>
          </select>
          <select
            value={tagFilter}
            onChange={(e) => {
              setTagFilter(e.target.value);
              void fetchContacts(1, search, consentFilter, e.target.value);
            }}
            className="px-3 py-2 text-sm border rounded-lg"
          >
            <option value="">All Tags</option>
            {tags.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t._count.assignments})
              </option>
            ))}
          </select>
        </div>

        {selectedIds.length > 0 ? (
          <div className="flex items-center gap-2">
            <input
              value={bulkTagName}
              onChange={(e) => setBulkTagName(e.target.value)}
              placeholder="Tag selected..."
              className="px-2.5 py-1.5 text-xs border rounded"
            />
            <button
              type="button"
              onClick={handleBulkTag}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs rounded bg-[#A67C52] text-white"
            >
              <Tag className="w-3 h-3" /> Apply ({selectedIds.length})
            </button>
          </div>
        ) : null}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr>
              <th className="px-3 py-3 w-8">
                <input
                  type="checkbox"
                  checked={contacts.length > 0 && selectedIds.length === contacts.length}
                  onChange={(e) =>
                    setSelectedIds(e.target.checked ? contacts.map((c) => c.id) : [])
                  }
                />
              </th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Phone (E.164)</th>
              <th className="px-4 py-3">City / Source</th>
              <th className="px-4 py-3">Consent</th>
              <th className="px-4 py-3">Tags</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {contacts.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50">
                <td className="px-3 py-3">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(c.id)}
                    onChange={(e) =>
                      setSelectedIds((prev) =>
                        e.target.checked ? [...prev, c.id] : prev.filter((id) => id !== c.id)
                      )
                    }
                  />
                </td>
                <td className="px-4 py-3 font-medium text-slate-900">
                  {c.name}
                  {c.email ? <p className="text-xs text-slate-500 font-normal">{c.email}</p> : null}
                </td>
                <td className="px-4 py-3 font-mono text-xs">{c.normalizedPhone}</td>
                <td className="px-4 py-3 text-xs text-slate-600">
                  {c.city || "—"} · {c.source}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      c.consentStatus === "OPTED_IN" && !c.isSuppressed
                        ? "bg-emerald-50 text-emerald-700"
                        : c.consentStatus === "OPTED_OUT" || c.isSuppressed
                          ? "bg-red-50 text-red-700"
                          : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {c.isSuppressed ? "SUPPRESSED" : c.consentStatus}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {c.tags.map((t) => (
                      <span
                        key={t.tag.id}
                        className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[11px]"
                      >
                        {t.tag.name}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-4 py-3 text-xs">
                  {c.consentStatus !== "OPTED_OUT" ? (
                    <button
                      type="button"
                      onClick={() => handleToggleConsent(c, "OPTED_OUT")}
                      className="inline-flex items-center gap-1 text-red-700 hover:underline"
                    >
                      <Ban className="w-3.5 h-3.5" /> Opt-Out
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleToggleConsent(c, "OPTED_IN")}
                      className="inline-flex items-center gap-1 text-emerald-700 hover:underline"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Re-Opt-In
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-xs text-slate-600">
        <span>
          Page {page} of {Math.max(1, Math.ceil(total / 25))}
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => fetchContacts(page - 1)}
            className="px-3 py-1.5 border rounded bg-white disabled:opacity-40"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={page * 25 >= total}
            onClick={() => fetchContacts(page + 1)}
            className="px-3 py-1.5 border rounded bg-white disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>

      {/* Add Contact Modal */}
      {addOpen ? (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleAddContact} className="bg-white rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex justify-between items-center border-b pb-2">
              <h2 className="font-semibold">Add Contact</h2>
              <button type="button" onClick={() => setAddOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Full Name *</label>
              <input
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full px-3 py-2 text-sm border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Phone (India +91 supported) *</label>
              <input
                required
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="+9198XXXXXXXX"
                className="w-full px-3 py-2 text-sm border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">City</label>
              <input
                value={newCity}
                onChange={(e) => setNewCity(e.target.value)}
                className="w-full px-3 py-2 text-sm border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Consent Status</label>
              <select
                value={newConsent}
                onChange={(e) => setNewConsent(e.target.value as typeof newConsent)}
                className="w-full px-3 py-2 text-sm border rounded-lg"
              >
                <option value="UNKNOWN">Unknown (Not eligible for marketing)</option>
                <option value="OPTED_IN">Opted-In (With evidence)</option>
                <option value="OPTED_OUT">Opted-Out</option>
              </select>
            </div>
            {newConsent === "OPTED_IN" ? (
              <div>
                <label className="block text-xs font-medium mb-1">Consent Evidence Reference</label>
                <input
                  value={newEvidence}
                  onChange={(e) => setNewEvidence(e.target.value)}
                  placeholder="Exhibition card #124"
                  className="w-full px-3 py-2 text-sm border rounded-lg"
                />
              </div>
            ) : null}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAddOpen(false)} className="px-4 py-2 text-xs border rounded-lg">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 text-xs bg-[#2C1810] text-white rounded-lg">
                Save Contact
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* Bulk CSV/XLSX Import Modal */}
      {importOpen ? (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleImportSubmit}
            className="bg-white rounded-xl max-w-xl w-full p-6 space-y-4"
          >
            <div className="flex justify-between items-center border-b pb-2">
              <h2 className="font-semibold">Bulk Contact Import (CSV / XLSX · 12,000+ Ready)</h2>
              <button type="button" onClick={() => setImportOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between bg-slate-50 p-3 rounded-lg text-xs">
              <span>Need a template?</span>
              <button
                type="button"
                onClick={downloadSampleCsv}
                className="text-[#A67C52] font-medium underline"
              >
                Download Sample CSV
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Select CSV or XLSX File *</label>
              <input
                type="file"
                accept=".csv,.xlsx"
                required
                onChange={(e) => setImportFile(e.target.files?.[0] ?? null)}
                className="w-full text-xs border p-2 rounded-lg"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div>
                <label className="block text-[11px] font-medium mb-1">Name Col</label>
                <input value={nameCol} onChange={(e) => setNameCol(e.target.value)} className="w-full px-2 py-1.5 text-xs border rounded" />
              </div>
              <div>
                <label className="block text-[11px] font-medium mb-1">Phone Col</label>
                <input value={phoneCol} onChange={(e) => setPhoneCol(e.target.value)} className="w-full px-2 py-1.5 text-xs border rounded" />
              </div>
              <div>
                <label className="block text-[11px] font-medium mb-1">Email Col</label>
                <input value={emailCol} onChange={(e) => setEmailCol(e.target.value)} className="w-full px-2 py-1.5 text-xs border rounded" />
              </div>
              <div>
                <label className="block text-[11px] font-medium mb-1">Tags Col</label>
                <input value={tagsCol} onChange={(e) => setTagsCol(e.target.value)} className="w-full px-2 py-1.5 text-xs border rounded" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Duplicate Handling</label>
              <select
                value={duplicateStrategy}
                onChange={(e) => setDuplicateStrategy(e.target.value as typeof duplicateStrategy)}
                className="w-full px-3 py-2 text-xs border rounded-lg"
              >
                <option value="SKIP">Skip Existing Contacts</option>
                <option value="UPDATE_NON_CONSENT">
                  Update Name/Email/City Only (Never Overwrites Opt-Out)
                </option>
              </select>
            </div>

            <div className="border-t pt-3 space-y-2">
              <label className="flex items-start gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={markOptedIn}
                  onChange={(e) => setMarkOptedIn(e.target.checked)}
                />
                <span>
                  Imported contacts have documented WhatsApp marketing consent (without this,
                  contacts import as <strong>UNKNOWN</strong> and are excluded from broadcasts).
                </span>
              </label>
              {markOptedIn ? (
                <input
                  required
                  value={consentEvidenceRef}
                  onChange={(e) => setConsentEvidenceRef(e.target.value)}
                  placeholder="Consent Evidence Reference (e.g. Storefront Opt-In Batch 2026)"
                  className="w-full px-3 py-2 text-xs border rounded-lg"
                />
              ) : null}
            </div>

            {importSummary ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-xs space-y-1">
                <p className="font-semibold text-emerald-900">Import Completed</p>
                <p>
                  Total: {importSummary.totalRows} · Created: {importSummary.createdCount} ·
                  Updated: {importSummary.updatedCount} · Duplicates: {importSummary.duplicateCount} ·
                  Invalid: {importSummary.invalidCount} · Opt-Out Preserved:{" "}
                  {importSummary.skippedOptOutCount}
                </p>
                {importSummary.errorReportCsv ? (
                  <a
                    href={`/api/contacts/import/${importSummary.id}?download=errors`}
                    className="inline-block text-red-700 underline font-medium pt-1"
                  >
                    Download Invalid/Duplicate Error Report CSV
                  </a>
                ) : null}
              </div>
            ) : null}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="px-4 py-2 text-xs border rounded-lg"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={importing}
                className="px-4 py-2 text-xs bg-[#2C1810] text-white rounded-lg disabled:opacity-50"
              >
                {importing ? "Importing Batches..." : "Run Import"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
