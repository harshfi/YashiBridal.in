import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import {
  ForbiddenError,
  getAdminSession,
  requireAdminSession,
  UnauthorizedError,
  type AdminSessionUser,
} from "@repo/auth";
import type { AdminRole } from "@repo/types";

export async function requireDashboardUser(
  allowedRoles?: readonly AdminRole[]
): Promise<AdminSessionUser> {
  const hdrs = await headers();
  const user = await getAdminSession(hdrs);
  if (!user) {
    redirect("/login");
  }
  if (
    allowedRoles &&
    allowedRoles.length > 0 &&
    user.role !== "SUPER_ADMIN" &&
    !allowedRoles.includes(user.role)
  ) {
    redirect("/?forbidden=1");
  }
  return user;
}

export async function withAdminApiAuth(
  reqHeaders: Headers,
  allowedRoles: readonly AdminRole[] | undefined,
  handler: (user: AdminSessionUser) => Promise<NextResponse>
): Promise<NextResponse> {
  try {
    const user = await requireAdminSession(reqHeaders, allowedRoles);
    return await handler(user);
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: err.message } },
        { status: 401 }
      );
    }
    if (err instanceof ForbiddenError) {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: err.message } },
        { status: 403 }
      );
    }
    return NextResponse.json(
      {
        error: {
          code: "BAD_REQUEST",
          message: err instanceof Error ? err.message : "Operation failed",
        },
      },
      { status: 400 }
    );
  }
}
