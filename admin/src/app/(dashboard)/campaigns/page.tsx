import React from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { listCampaigns } from "@repo/services";
import { formatINR } from "@repo/utils";
import { requireDashboardUser } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function CampaignsListPage() {
  await requireDashboardUser(["CAMPAIGN_MANAGER", "ANALYST"]);
  const { items, total } = await listCampaigns(1, 30);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            WhatsApp Campaigns ({total})
          </h1>
          <p className="text-sm text-slate-500">
            Durable PostgreSQL-queued campaigns with pause, resume, cancellation, and delivery
            tracking.
          </p>
        </div>
        <Link
          href="/campaigns/create"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2C1810] text-white text-sm font-medium"
        >
          <Plus className="w-4 h-4" /> Create Campaign
        </Link>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Campaign</th>
              <th className="px-4 py-3">Template</th>
              <th className="px-4 py-3">Eligible</th>
              <th className="px-4 py-3">Estimated Cost</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <Link href={`/campaigns/${c.id}`} className="font-medium text-slate-900 hover:underline">
                    {c.name}
                  </Link>
                  {c.isDryRun ? (
                    <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                      DRY RUN
                    </span>
                  ) : null}
                </td>
                <td className="px-4 py-3 text-xs font-mono text-slate-600">{c.template.name}</td>
                <td className="px-4 py-3">{c.eligibleCount.toLocaleString("en-IN")}</td>
                <td className="px-4 py-3">{formatINR(c.estimatedCostPaise)}</td>
                <td className="px-4 py-3">
                  <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-800">
                    {c.status}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <Link href={`/campaigns/${c.id}`} className="text-xs text-[#A67C52] hover:underline">
                    Analytics &amp; Controls
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
