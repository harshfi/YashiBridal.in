import React from "react";
import { getAdminDashboardOverview } from "@repo/services";
import { formatINR } from "@repo/utils";
import { requireDashboardUser } from "@/lib/admin-auth";
import { OverviewTrendsChart } from "@/components/charts/OverviewTrendsChart";

export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage() {
  await requireDashboardUser(["ANALYST"]);
  const data = await getAdminDashboardOverview(30);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Storefront &amp; Campaign Analytics</h1>
        <p className="text-sm text-slate-500">
          Real first-party catalogue events and WhatsApp delivery funnel metrics. WhatsApp enquiry
          clicks are never reported as confirmed sales.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Product Views (30d)</p>
          <p className="text-2xl font-semibold mt-1">{data.catalogue.productViews}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">WhatsApp Order Clicks (30d)</p>
          <p className="text-2xl font-semibold mt-1">{data.catalogue.whatsappOrderClicks}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Messages Delivered / Read</p>
          <p className="text-2xl font-semibold mt-1">
            {data.whatsapp.messagesDelivered} / {data.whatsapp.messagesRead}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Estimated Campaign Cost</p>
          <p className="text-2xl font-semibold mt-1">
            {formatINR(data.whatsapp.estimatedCampaignCostPaise)}
          </p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">30-Day Discovery &amp; Enquiry Trend</h2>
        <OverviewTrendsChart data={data.trends} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="text-sm font-semibold">Most Viewed Products</h2>
          <ul className="divide-y divide-slate-100 text-sm">
            {data.catalogue.mostViewedProducts.map((row) => (
              <li key={row.product!.id} className="py-2 flex justify-between">
                <span>{row.product!.name}</span>
                <span className="font-semibold">{row.count} views</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="text-sm font-semibold">Most Enquired Products</h2>
          <ul className="divide-y divide-slate-100 text-sm">
            {data.catalogue.mostEnquiredProducts.map((row) => (
              <li key={row.product!.id} className="py-2 flex justify-between">
                <span>{row.product!.name}</span>
                <span className="font-semibold">{row.count} clicks</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
