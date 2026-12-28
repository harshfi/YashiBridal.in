import React from "react";
import { listAuditLogs } from "@repo/services";
import { requireDashboardUser } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminAuditLogsPage() {
  await requireDashboardUser(["SUPER_ADMIN", "ANALYST"]);
  const { items, total } = await listAuditLogs({ page: 1, pageSize: 50 });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Administrative Audit Logs ({total})</h1>
        <p className="text-sm text-slate-500">
          Immutable log of catalogue, contact import/export, campaign, and settings actions.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Resource</th>
              <th className="px-4 py-3">Metadata</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {items.map((log) => (
              <tr key={log.id}>
                <td className="px-4 py-3 whitespace-nowrap text-slate-500">
                  {log.createdAt.toISOString().replace("T", " ").slice(0, 19)}
                </td>
                <td className="px-4 py-3 text-slate-800">{log.actorEmail ?? "System"}</td>
                <td className="px-4 py-3 font-mono font-medium text-slate-900">{log.action}</td>
                <td className="px-4 py-3 text-slate-600">
                  {log.resourceType}
                  {log.resourceId ? ` (${log.resourceId.slice(0, 10)})` : ""}
                </td>
                <td className="px-4 py-3 text-slate-500 font-mono max-w-xs truncate">
                  {JSON.stringify(log.metadata)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
