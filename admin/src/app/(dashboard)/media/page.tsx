import React from "react";
import { listMediaLibrary } from "@repo/services";
import { getCloudinaryStatus } from "@repo/integrations/cloudinary";
import { requireDashboardUser } from "@/lib/admin-auth";
import { MediaLibraryManager } from "@/components/media/MediaLibraryManager";

export const dynamic = "force-dynamic";

export default async function AdminMediaPage() {
  await requireDashboardUser(["CATALOG_MANAGER"]);
  const [media, cloudStatus] = await Promise.all([
    listMediaLibrary({ page: 1, pageSize: 100 }),
    Promise.resolve(getCloudinaryStatus()),
  ]);

  return (
    <MediaLibraryManager
      initialItems={media.items}
      cloudinaryConfigured={cloudStatus.configured}
    />
  );
}
