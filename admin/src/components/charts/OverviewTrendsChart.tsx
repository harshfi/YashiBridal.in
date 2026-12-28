"use client";

import React from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

export function OverviewTrendsChart({
  data,
}: {
  data: Array<{ date: string; views: number; enquiries: number }>;
}) {
  if (data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-lg">
        No product view or WhatsApp enquiry events recorded in this period yet.
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#64748B" }} />
          <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
          <Tooltip />
          <Area
            type="monotone"
            dataKey="views"
            name="Product Views"
            stroke="#2C1810"
            fill="#2C1810"
            fillOpacity={0.12}
          />
          <Area
            type="monotone"
            dataKey="enquiries"
            name="WhatsApp Clicks"
            stroke="#A67C52"
            fill="#A67C52"
            fillOpacity={0.2}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
