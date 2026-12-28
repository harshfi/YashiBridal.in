#!/usr/bin/env bash
set -euo pipefail

# Packages the standalone campaign worker into a standard AWS Lambda ZIP bundle
# without Docker or container images.

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
WORKER_DIR="$ROOT_DIR/packages/campaign-worker"
BUILD_DIR="$WORKER_DIR/dist"
ZIP_PATH="$BUILD_DIR/campaign-worker-lambda.zip"

cd "$ROOT_DIR"
pnpm --filter @repo/database db:generate
pnpm --filter @repo/campaign-worker build

rm -f "$ZIP_PATH"
cd "$BUILD_DIR"
zip -j "$ZIP_PATH" lambda.cjs

echo "Created AWS Lambda ZIP package: $ZIP_PATH ($(du -h "$ZIP_PATH" | cut -f1))"
