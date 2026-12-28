import React from "react";
import Link from "next/link";
import { getAdminDashboardOverview } from "@repo/services";
import { formatINR } from "@repo/utils";
import { OverviewTrendsChart } from "@/components/charts/OverviewTrendsChart";
import { requireDashboardUser } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  await requireDashboardUser();
  const data = await getAdminDashboardOverview(30);

  const catalogueCards = [
    { label: "Total Products", value: data.catalogue.totalProducts },
    { label: "Active Products", value: data.catalogue.activeProducts },
    { label: "Inactive Products", value: data.catalogue.inactiveProducts },
    { label: "Categories / Collections", value: `${data.catalogue.totalCategories} / ${data.catalogue.totalCollections}` },
    { label: "Product Views (30d)", value: data.catalogue.productViews },
    { label: "WhatsApp Enquiry Clicks (30d)", value: data.catalogue.whatsappOrderClicks },
  ];

  const whatsappCards = [
    { label: "Total Contacts", value: data.whatsapp.totalContacts.toLocaleString("en-IN") },
    { label: "Opted-In Contacts", value: data.whatsapp.optedInContacts.toLocaleString("en-IN") },
    { label: "Unsubscribed / Suppressed", value: `${data.whatsapp.optedOutContacts} / ${data.whatsapp.suppressedContacts}` },
    { label: "Campaigns (Active / Scheduled)", value: `${data.whatsapp.totalCampaigns} (${data.whatsapp.activeCampaigns}/${data.whatsapp.scheduledCampaigns})` },
    { label: "Messages Delivered / Read", value: `${data.whatsapp.messagesDelivered} / ${data.whatsapp.messagesRead}` },
    { label: "Estimated Campaign Cost", value: formatINR(data.whatsapp.estimatedCampaignCostPaise) },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Dashboard Overview</h1>
          <p className="text-sm text-slate-500">
            Live PostgreSQL metrics across catalogue discovery and WhatsApp marketing.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/products"
            className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white hover:bg-slate-50"
          >
            Manage Products
          </Link>
          <Link
            href="/campaigns/create"
            className="px-4 py-2 text-xs font-medium rounded-lg bg-[#2C1810] text-white hover:bg-[#1C1917]"
          >
            New WhatsApp Campaign
          </Link>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-xs uppercase tracking-wider font-semibold text-slate-500">
          Catalogue &amp; Storefront Discovery
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {catalogueCards.map((c) => (
            <div key={c.label} className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500">{c.label}</p>
              <p className="text-xl font-semibold text-slate-900 mt-1">{c.value}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-xs uppercase tracking-wider font-semibold text-slate-500">
          WhatsApp Contacts &amp; Campaign Delivery
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {whatsappCards.map((c) => (
            <div key={c.label} className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500">{c.label}</p>
              <p className="text-xl font-semibold text-slate-900 mt-1">{c.value}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Product Views vs WhatsApp Enquiry Clicks (30d)
            </h2>
            <span className="text-xs text-slate-500">Click events are not confirmed sales</span>
          </div>
          <OverviewTrendsChart data={data.trends} />
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">Most Enquired Products</h2>
          {data.catalogue.mostEnquiredProducts.length === 0 ? (
            <p className="text-xs text-slate-500">No WhatsApp enquiry clicks recorded yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100 text-sm">
              {data.catalogue.mostEnquiredProducts.map((item) => (
                <li key={item.product!.id} className="py-2.5 flex items-center justify-between gap-2">
                  <span className="truncate text-slate-800">{item.product!.name}</span>
                  <span className="text-xs font-semibold text-[#A67C52] shrink-0">
                    {item.count} clicks
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Recent Campaigns</h2>
            <Link href="/campaigns" className="text-xs text-[#A67C52] hover:underline">
              View all
            </Link>
          </div>
          {data.recentCampaigns.length === 0 ? (
            <p className="text-xs text-slate-500">No campaigns created yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100 text-sm">
              {data.recentCampaigns.map((camp) => (
                <li key={camp.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <Link href={`/campaigns/${camp.id}`} className="font-medium text-slate-900 hover:underline">
                      {camp.name}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {camp.eligibleCount} recipients · {camp.template.name}
                    </p>
                  </div>
                  <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                    {camp.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Recent Incoming Messages</h2>
            <Link href="/messages" className="text-xs text-[#A67C52] hover:underline">
              Open inbox
            </Link>
          </div>
          {data.recentConversations.length === 0 ? (
            <p className="text-xs text-slate-500">No WhatsApp webhook conversations recorded yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100 text-sm">
              {data.recentConversations.map((conv) => (
                <li key={conv.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 truncate">{conv.displayName}</p>
                    <p className="text-xs text-slate-500 truncate">{conv.lastMessagePreview}</p>
                  </div>
                  {conv.unreadCount > 0 ? (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-[#2C1810] text-white">
                      {conv.unreadCount}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
