import crypto from "node:crypto";
import { createLogger } from "@repo/utils";

const logger = createLogger("integrations:aws-lambda");

function sha256Hex(payload: string): string {
  return crypto.createHash("sha256").update(payload, "utf8").digest("hex");
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return crypto.createHmac("sha256", key).update(data, "utf8").digest();
}

function deriveSigningKey(
  secretAccessKey: string,
  dateStamp: string,
  region: string,
  service: string
): Buffer {
  const kDate = hmacSha256(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  return hmacSha256(kService, "aws4_request");
}

export interface AsyncLambdaInvokeResult {
  invoked: boolean;
  status?: number;
  skippedReason?: string;
}

/**
 * Triggers an asynchronous AWS Lambda execution (`InvocationType: Event`) using
 * pure-Node AWS Signature Version 4 so Admin campaign launches on AWS Amplify do not
 * depend on Next.js `after()` or external SDK bloat.
 */
export async function invokeLambdaAsync(params: {
  functionName: string;
  payload: Record<string, unknown>;
  region?: string;
}): Promise<AsyncLambdaInvokeResult> {
  const accessKeyId = (
    process.env.AWS_LAMBDA_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID
  )?.trim();
  const secretAccessKey = (
    process.env.AWS_LAMBDA_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY
  )?.trim();
  const sessionToken = process.env.AWS_SESSION_TOKEN?.trim();
  const region = (params.region || process.env.AWS_REGION || "ap-southeast-1").trim();

  if (!accessKeyId || !secretAccessKey || !params.functionName.trim()) {
    return { invoked: false, skippedReason: "missing_aws_lambda_credentials" };
  }

  const host = `lambda.${region}.amazonaws.com`;
  const encodedFn = encodeURIComponent(params.functionName.trim());
  const canonicalUri = `/2015-03-31/functions/${encodedFn}/invocations`;
  const endpoint = `https://${host}${canonicalUri}`;
  const body = JSON.stringify(params.payload);

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = sha256Hex(body);

  const signedHeaderMap: Record<string, string> = {
    host,
    "x-amz-date": amzDate,
    "x-amz-invocation-type": "Event",
    ...(sessionToken ? { "x-amz-security-token": sessionToken } : {}),
  };

  const sortedKeys = Object.keys(signedHeaderMap).sort();
  const canonicalHeaders = sortedKeys.map((k) => `${k}:${signedHeaderMap[k]}\n`).join("");
  const signedHeaders = sortedKeys.join(";");
  const canonicalRequest = [
    "POST",
    canonicalUri,
    "",
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const credentialScope = `${dateStamp}/${region}/lambda/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const signingKey = deriveSigningKey(secretAccessKey, dateStamp, region, "lambda");
  const signature = crypto
    .createHmac("sha256", signingKey)
    .update(stringToSign, "utf8")
    .digest("hex");

  const authorization = `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-amz-date": amzDate,
        "x-amz-invocation-type": "Event",
        Authorization: authorization,
        ...(sessionToken ? { "x-amz-security-token": sessionToken } : {}),
      },
      body,
      signal: controller.signal,
    });

    if (res.status === 202 || res.ok) {
      logger.info("Triggered async AWS Lambda campaign worker", {
        functionName: params.functionName,
        region,
        status: res.status,
      });
      return { invoked: true, status: res.status };
    }

    logger.warn("Async Lambda trigger returned non-202 status", {
      status: res.status,
      functionName: params.functionName,
    });
    return { invoked: false, status: res.status };
  } catch (err) {
    logger.warn("Async Lambda trigger request failed", {
      error: err instanceof Error ? err.message : "Unknown error",
    });
    return { invoked: false };
  } finally {
    clearTimeout(timer);
  }
}
