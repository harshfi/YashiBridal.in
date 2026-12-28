import React from "react";
import { listAdminCollections } from "@repo/services";
import { requireDashboardUser } from "@/lib/admin-auth";
import { CollectionsManager } from "@/components/products/CollectionsManager";

export const dynamic = "force-dynamic";

export default async function AdminCollectionsPage() {
  await requireDashboardUser(["CATALOG_MANAGER"]);
  const items = await listAdminCollections();
  return <CollectionsManager initialItems={items} />;
}
