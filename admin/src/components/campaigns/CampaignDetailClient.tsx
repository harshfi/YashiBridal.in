"use client";

import React, { useEffect, useState } from "react";
import { Download, Pause, Play, XCircle } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { formatINR } from "@repo/utils";

interface CampaignAnalyticsPayload {
  campaign: {
    id: string;
    name: string;
    status: string;
    isDryRun: boolean;
    eligibleCount: number;
    estimatedCostPaise: number;
    template: { name: string; category: string };
  };
  counts: Record<string, number>;
  metrics: {
    eligibleCount: number;
    submittedTotal: number;
    deliveredTotal: number;
    readTotal: number;
    failedTotal: number;
    submissionRate: number;
    deliveryRate: number;
    readRate: number;
    failureRate: number;
    referralVisits: number;
    enquiryClicks: number;
  };
  failureReasons: Array<{ code: string; reason: string; count: number }>;
}

interface RecipientRow {
  id: string;
  recipientName: string;
  recipientPhone: string;
  status: string;
  attemptCount: number;
  providerMessageId: string | null;
  failureReason: string | null;
}

export function CampaignDetailClient({
  initialAnalytics,
  initialRecipients,
  initialTotalRecipients,
}: {
  initialAnalytics: CampaignAnalyticsPayload;
  initialRecipients: RecipientRow[];
  initialTotalRecipients: number;
}) {
  const [data, setData] = useState(initialAnalytics);
  const [recipients, setRecipients] = useState(initialRecipients);
  const [totalRecipients, setTotalRecipients] = useState(initialTotalRecipients);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const refresh = async (p = page, st = statusFilter, q = search) => {
    const [aRes, rRes] = await Promise.all([
      fetch(`/api/campaigns/${data.campaign.id}/analytics`),
      fetch(
        `/api/campaigns/${data.campaign.id}/recipients?page=${p}&pageSize=25${
          st ? `&status=${st}` : ""
        }${q ? `&search=${encodeURIComponent(q)}` : ""}`
      ),
    ]);
    if (aRes.ok) setData(await aRes.json());
    if (rRes.ok) {
      const rJson = (await rRes.json()) as { items: RecipientRow[]; total: number };
      setRecipients(rJson.items);
      setTotalRecipients(rJson.total);
    }
  };

  // Adaptive polling for active campaigns, paused automatically when browser tab is hidden
  useEffect(() => {
    if (data.campaign.status !== "RUNNING" && data.campaign.status !== "QUEUED") {
      return;
    }
    const timer = setInterval(() => {
      if (!document.hidden) {
        void refresh();
      }
    }, 4000);
    return () => clearInterval(timer);
  }, [data.campaign.status, page, statusFilter, search]);

  const handleAction = async (action: "pause" | "resume" | "cancel") => {
    if (
      action === "cancel" &&
      !window.confirm("Cancel all remaining unsent recipients in this campaign?")
    ) {
      return;
    }
    const res = await fetch(`/api/campaigns/${data.campaign.id}/${action}`, {
      method: "POST",
    });
    if (res.ok) await refresh();
  };

  const chartData = [
    { stage: "Queued", count: data.counts.QUEUED ?? 0 },
    { stage: "Submitted", count: data.metrics.submittedTotal },
    { stage: "Delivered", count: data.metrics.deliveredTotal },
    { stage: "Read", count: data.metrics.readTotal },
    { stage: "Failed", count: data.metrics.failedTotal },
    { stage: "Skipped", count: data.counts.SKIPPED ?? 0 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold text-slate-900">{data.campaign.name}</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-200 text-slate-800">
              {data.campaign.status}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Template: {data.campaign.template.name} ({data.campaign.template.category}) · Est.
            Cost: {formatINR(data.campaign.estimatedCostPaise)}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {data.campaign.status === "RUNNING" ? (
            <button
              type="button"
              onClick={() => handleAction("pause")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs border border-amber-300 bg-amber-50 text-amber-900 rounded-lg"
            >
              <Pause className="w-3.5 h-3.5" /> Pause
            </button>
          ) : null}
          {data.campaign.status === "PAUSED" ? (
            <button
              type="button"
              onClick={() => handleAction("resume")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs bg-[#2C1810] text-white rounded-lg"
            >
              <Play className="w-3.5 h-3.5" /> Resume
            </button>
          ) : null}
          {["RUNNING", "PAUSED", "SCHEDULED", "QUEUED"].includes(data.campaign.status) ? (
            <button
              type="button"
              onClick={() => handleAction("cancel")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs border border-red-300 bg-red-50 text-red-800 rounded-lg"
            >
              <XCircle className="w-3.5 h-3.5" /> Cancel Unsent
            </button>
          ) : null}
          <a
            href={`/api/campaigns/${data.campaign.id}/export`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs border border-slate-300 bg-white rounded-lg"
          >
            <Download className="w-3.5 h-3.5" /> Export Report CSV
          </a>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Eligible</p>
          <p className="text-xl font-semibold mt-1">{data.metrics.eligibleCount.toLocaleString("en-IN")}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Submission Rate</p>
          <p className="text-xl font-semibold mt-1">{data.metrics.submissionRate.toFixed(1)}%</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Delivery Rate (of Submitted)</p>
          <p className="text-xl font-semibold mt-1">{data.metrics.deliveryRate.toFixed(1)}%</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Read Rate (of Delivered)*</p>
          <p className="text-xl font-semibold mt-1">{data.metrics.readRate.toFixed(1)}%</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Failed</p>
          <p className="text-xl font-semibold text-red-700 mt-1">{data.metrics.failedTotal}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold">Recipient Status Funnel</h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="stage" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#2C1810" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[11px] text-slate-500">
            *Read tracking depends on recipient WhatsApp privacy settings and Meta webhook delivery.
          </p>
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold">Failure Breakdown</h2>
          {data.failureReasons.length === 0 ? (
            <p className="text-xs text-slate-500">No failures recorded.</p>
          ) : (
            <ul className="divide-y divide-slate-100 text-xs">
              {data.failureReasons.map((f) => (
                <li key={`${f.code}-${f.reason}`} className="py-2 flex justify-between gap-2">
                  <span className="text-slate-700">
                    <strong>{f.code}:</strong> {f.reason}
                  </span>
                  <span className="font-semibold text-red-700">{f.count}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold">
            Recipients ({totalRecipients.toLocaleString("en-IN")})
          </h2>
          <div className="flex gap-2">
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                void refresh(1, statusFilter, e.target.value);
              }}
              placeholder="Search name or phone..."
              className="px-3 py-1.5 text-xs border rounded-lg"
            />
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                void refresh(1, e.target.value, search);
              }}
              className="px-3 py-1.5 text-xs border rounded-lg"
            >
              <option value="">All Statuses</option>
              <option value="QUEUED">QUEUED</option>
              <option value="SUBMITTED">SUBMITTED</option>
              <option value="SENT">SENT</option>
              <option value="DELIVERED">DELIVERED</option>
              <option value="READ">READ</option>
              <option value="FAILED">FAILED</option>
              <option value="SKIPPED">SKIPPED</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2">Recipient</th>
                <th className="px-3 py-2">Phone</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Attempts</th>
                <th className="px-3 py-2">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recipients.map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2 font-medium">{r.recipientName}</td>
                  <td className="px-3 py-2 font-mono">{r.recipientPhone}</td>
                  <td className="px-3 py-2 font-semibold">{r.status}</td>
                  <td className="px-3 py-2">{r.attemptCount}</td>
                  <td className="px-3 py-2 text-slate-500">
                    {r.failureReason || r.providerMessageId || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex justify-between items-center text-xs text-slate-500">
          <span>Page {page}</span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => {
                const next = page - 1;
                setPage(next);
                void refresh(next);
              }}
              className="px-3 py-1 border rounded disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page * 25 >= totalRecipients}
              onClick={() => {
                const next = page + 1;
                setPage(next);
                void refresh(next);
              }}
              className="px-3 py-1 border rounded disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
