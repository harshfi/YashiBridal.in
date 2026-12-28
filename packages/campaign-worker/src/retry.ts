import type { WhatsAppErrorCategory } from "@repo/integrations/whatsapp";

export interface RetryDecision {
  shouldRetry: boolean;
  nextAttemptAt?: Date;
  terminalStatus: "FAILED" | "UNKNOWN" | "RETRY_SCHEDULED";
}

export function decideRetry(params: {
  errorCategory: WhatsAppErrorCategory;
  attemptCount: number;
  maxAttempts: number;
  retryAfterSeconds?: number;
}): RetryDecision {
  if (params.errorCategory === "AMBIGUOUS_TIMEOUT") {
    // Do not blindly resend when provider may have accepted the original request
    return {
      shouldRetry: false,
      terminalStatus: "UNKNOWN",
    };
  }

  if (
    params.errorCategory === "PERMANENT" ||
    params.errorCategory === "ACCOUNT_RESTRICTED"
  ) {
    return {
      shouldRetry: false,
      terminalStatus: "FAILED",
    };
  }

  if (params.attemptCount >= params.maxAttempts) {
    return {
      shouldRetry: false,
      terminalStatus: "FAILED",
    };
  }

  const baseDelayMs = params.retryAfterSeconds
    ? params.retryAfterSeconds * 1000
    : Math.min(60_000, 1000 * Math.pow(2, params.attemptCount));
  const jitterMs = Math.floor(Math.random() * 500);

  return {
    shouldRetry: true,
    nextAttemptAt: new Date(Date.now() + baseDelayMs + jitterMs),
    terminalStatus: "RETRY_SCHEDULED",
  };
}
