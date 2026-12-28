import { NextRequest, NextResponse } from "next/server";
import {
  archiveContact,
  updateContact,
  updateContactConsentAdmin,
} from "@repo/services";
import { ConsentStatus } from "@repo/database";
import { withAdminApiAuth } from "@/lib/admin-auth";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAdminApiAuth(req.headers, ["CAMPAIGN_MANAGER"], async (user) => {
    const { id } = await params;
    const body = (await req.json()) as {
      consentStatus?: ConsentStatus;
      consentSource?: string;
      consentEvidenceRef?: string;
      [key: string]: unknown;
    };

    if (body.consentStatus) {
      const updated = await updateContactConsentAdmin(
        id,
        body.consentStatus,
        body.consentSource ?? "ADMIN_UPDATE",
        body.consentEvidenceRef ?? null,
        user
      );
      return NextResponse.json({ item: updated });
    }

    const updated = await updateContact(id, body, user);
    return NextResponse.json({ item: updated });
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAdminApiAuth(req.headers, ["CAMPAIGN_MANAGER"], async (user) => {
    const { id } = await params;
    const item = await archiveContact(id, user);
    return NextResponse.json({ item });
  });
}
