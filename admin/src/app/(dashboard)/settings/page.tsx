import React from "react";
import { getStoreSettings } from "@repo/services";
import { getCloudinaryStatus } from "@repo/integrations/cloudinary";
import { getWhatsAppConnectionStatus } from "@repo/integrations/whatsapp";
import { requireDashboardUser } from "@/lib/admin-auth";
import { SettingsForm } from "@/components/forms/SettingsForm";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await requireDashboardUser(["SUPER_ADMIN"]);
  const settings = await getStoreSettings();
  const waStatus = getWhatsAppConnectionStatus();
  const cloudStatus = getCloudinaryStatus();

  return (
    <SettingsForm
      initialSettings={settings}
      integrationsStatus={{
        whatsappMode: waStatus.mode,
        whatsappConfigured: waStatus.configured,
        graphApiVersion: waStatus.graphApiVersion,
        cloudinaryConfigured: cloudStatus.configured,
      }}
    />
  );
}
