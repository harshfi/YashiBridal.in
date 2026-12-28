import "dotenv/config";
import { prisma } from "./client";
import { AdminRole } from "@prisma/client";
import { hashPassword } from "better-auth/crypto";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

/**
 * Secure CLI command (`pnpm admin:create`) to provision the initial SUPER_ADMIN
 * or additional administrators without exposing public signup.
 * Accepts ADMIN_EMAIL / ADMIN_PASSWORD / ADMIN_NAME env vars for non-interactive CI/setup,
 * or prompts interactively when omitted.
 */
async function main() {
  let email = process.env.ADMIN_EMAIL?.trim() ?? "";
  let name = process.env.ADMIN_NAME?.trim() ?? "";
  let password = process.env.ADMIN_PASSWORD ?? "";
  const roleArg = (process.env.ADMIN_ROLE?.trim() ?? "SUPER_ADMIN") as AdminRole;

  if (!email || !password) {
    const rl = readline.createInterface({ input, output });
    try {
      if (!name) name = (await rl.question("Administrator full name: ")).trim();
      if (!email) email = (await rl.question("Administrator email: ")).trim().toLowerCase();
      if (!password) password = await rl.question("Administrator password (min 12 chars): ");
    } finally {
      rl.close();
    }
  }

  email = email.toLowerCase();
  if (!email || !email.includes("@")) {
    throw new Error("A valid administrator email is required.");
  }
  if (!password || password.length < 12) {
    throw new Error("Password must be at least 12 characters.");
  }
  if (!name) {
    name = "Store Administrator";
  }

  const hashedPassword = await hashPassword(password);

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    await prisma.user.update({
      where: { id: existing.id },
      data: { name, role: roleArg, isActive: true, emailVerified: true },
    });
    const account = await prisma.account.findFirst({
      where: { userId: existing.id, providerId: "credential" },
    });
    if (account) {
      await prisma.account.update({
        where: { id: account.id },
        data: { password: hashedPassword },
      });
    } else {
      await prisma.account.create({
        data: {
          accountId: existing.id,
          providerId: "credential",
          userId: existing.id,
          password: hashedPassword,
        },
      });
    }
    console.log(`Updated administrator account: ${email} (${roleArg})`);
    return;
  }

  const user = await prisma.user.create({
    data: {
      name,
      email,
      emailVerified: true,
      role: roleArg,
      isActive: true,
    },
  });

  await prisma.account.create({
    data: {
      accountId: user.id,
      providerId: "credential",
      userId: user.id,
      password: hashedPassword,
    },
  });

  console.log(`Provisioned administrator account: ${email} (${roleArg})`);
}

main()
  .catch((err) => {
    console.error("Failed to create administrator:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
