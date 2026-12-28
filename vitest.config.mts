import path from "node:path";
import { defineConfig } from "vitest/config";

const rootDir = import.meta.dirname;

export default defineConfig({
  resolve: {
    alias: {
      "@repo/types": path.resolve(rootDir, "packages/types/src/index.ts"),
      "@repo/config/env": path.resolve(rootDir, "packages/config/src/env.ts"),
      "@repo/config": path.resolve(rootDir, "packages/config/src/index.ts"),
      "@repo/utils": path.resolve(rootDir, "packages/utils/src/index.ts"),
      "@repo/validators": path.resolve(rootDir, "packages/validators/src/index.ts"),
      "@repo/database": path.resolve(rootDir, "packages/database/src/index.ts"),
      "@repo/auth/client": path.resolve(rootDir, "packages/auth/src/client.ts"),
      "@repo/auth": path.resolve(rootDir, "packages/auth/src/index.ts"),
      "@repo/integrations/whatsapp": path.resolve(
        rootDir,
        "packages/integrations/src/whatsapp.ts"
      ),
      "@repo/integrations/cloudinary": path.resolve(
        rootDir,
        "packages/integrations/src/cloudinary.ts"
      ),
      "@repo/integrations/revalidation": path.resolve(
        rootDir,
        "packages/integrations/src/revalidation.ts"
      ),
      "@repo/integrations": path.resolve(rootDir, "packages/integrations/src/index.ts"),
      "@repo/services": path.resolve(rootDir, "packages/services/src/index.ts"),
      "@repo/campaign-worker": path.resolve(
        rootDir,
        "packages/campaign-worker/src/index.ts"
      ),
    },
  },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts", "tests/integration/**/*.test.ts"],
    fileParallelism: false,
    testTimeout: 30_000,
    env: {
      DATABASE_URL:
        process.env.TEST_DATABASE_URL ||
        "postgresql://sapnilbiswas@localhost:5432/yashibridal_test?sslmode=disable",
      WHATSAPP_SEND_MODE: "mock",
    },
  },
});
