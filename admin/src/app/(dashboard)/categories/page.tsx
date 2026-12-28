import React from "react";
import { listAdminCategories } from "@repo/services";
import { requireDashboardUser } from "@/lib/admin-auth";
import { CategoriesManager } from "@/components/products/CategoriesManager";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  await requireDashboardUser(["CATALOG_MANAGER"]);
  const items = await listAdminCategories();
  return <CategoriesManager initialItems={items} />;
}
