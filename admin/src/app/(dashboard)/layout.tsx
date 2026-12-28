import React from "react";
import { requireDashboardUser } from "@/lib/admin-auth";
import { AdminShell } from "@/components/layout/AdminShell";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireDashboardUser();
  return <AdminShell user={user}>{children}</AdminShell>;
}
