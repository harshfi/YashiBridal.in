import React from "react";
import { getHomepageSections, getStoreSettings } from "@repo/services";
import { requireDashboardUser } from "@/lib/admin-auth";
import { AppearanceForm } from "@/components/forms/AppearanceForm";

export const dynamic = "force-dynamic";

export default async function AdminAppearancePage() {
  await requireDashboardUser(["CATALOG_MANAGER"]);
  const [settings, sections] = await Promise.all([
    getStoreSettings(),
    getHomepageSections(),
  ]);

  return (
    <AppearanceForm
      initialSettings={settings}
      initialSections={sections}
      storefrontUrl={process.env.STOREFRONT_URL || "http://localhost:3000"}
    />
  );
}
