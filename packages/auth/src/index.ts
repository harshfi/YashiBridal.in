import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { prisma } from "@repo/database";
import type { AdminRole } from "@repo/types";

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  secret:
    process.env.BETTER_AUTH_SECRET ||
    (process.env.NODE_ENV !== "production"
      ? "dev-only-better-auth-secret-change-in-production-32chars"
      : undefined),
  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3001",
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: 12,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24,
    cookieCache: {
      enabled: true,
      maxAge: 60 * 5,
    },
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 15,
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "CATALOG_MANAGER",
        input: false,
      },
      isActive: {
        type: "boolean",
        required: false,
        defaultValue: true,
        input: false,
      },
    },
  },
  plugins: [nextCookies()],
});

export interface AdminSessionUser {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  isActive: boolean;
}

export class UnauthorizedError extends Error {
  readonly status = 401;
  constructor(message = "Authentication required") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

export class ForbiddenError extends Error {
  readonly status = 403;
  constructor(message = "Insufficient administrator permissions") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export function hasAdminPermission(
  role: AdminRole,
  allowedRoles?: readonly AdminRole[]
): boolean {
  if (role === "SUPER_ADMIN") return true;
  if (!allowedRoles || allowedRoles.length === 0) return true;
  return allowedRoles.includes(role);
}

export async function getAdminSession(
  requestHeaders: Headers
): Promise<AdminSessionUser | null> {
  const session = await auth.api.getSession({
    headers: requestHeaders,
  });

  if (!session?.user) return null;

  const user = session.user as unknown as {
    id: string;
    email: string;
    name: string;
    role?: AdminRole;
    isActive?: boolean;
  };

  if (user.isActive === false) {
    return null;
  }

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role ?? "CATALOG_MANAGER",
    isActive: user.isActive ?? true,
  };
}

export async function requireAdminSession(
  requestHeaders: Headers,
  allowedRoles?: readonly AdminRole[]
): Promise<AdminSessionUser> {
  const user = await getAdminSession(requestHeaders);
  if (!user) {
    throw new UnauthorizedError();
  }
  if (!hasAdminPermission(user.role, allowedRoles)) {
    throw new ForbiddenError();
  }
  return user;
}
