import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const workerDir = path.resolve(import.meta.dirname, "..");
const bundlePath = path.join(workerDir, "dist/lambda/index.cjs");
const zipPath = path.join(workerDir, "dist/lambda.zip");

if (!fs.existsSync(bundlePath)) {
  throw new Error(`Expected esbuild Lambda bundle at ${bundlePath}`);
}

if (fs.existsSync(zipPath)) {
  fs.rmSync(zipPath);
}

try {
  execFileSync("zip", ["-j", "-q", zipPath, bundlePath], { stdio: "inherit" });
} catch {
  // Fallback via python3 zipfile for CI runners without the `zip` binary
  execFileSync(
    "python3",
    [
      "-c",
      "import zipfile, sys; z=zipfile.ZipFile(sys.argv[1],'w',zipfile.ZIP_DEFLATED); z.write(sys.argv[2],'index.cjs'); z.close()",
      zipPath,
      bundlePath,
    ],
    { stdio: "inherit" }
  );
}

const sizeKb = Math.round(fs.statSync(zipPath).size / 1024);
console.log(`Packaged zero-Docker AWS Lambda artifact: dist/lambda.zip (${sizeKb} KB)`);
