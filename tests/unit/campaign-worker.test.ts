import { beforeEach, describe, expect, it, vi } from "vitest";
import { decideRetry, runWithConcurrency } from "@repo/campaign-worker";

describe("@repo/campaign-worker: retry policy & concurrency limiter", () => {
  it("never resends AMBIGUOUS_TIMEOUT and marks UNKNOWN for reconciliation", () => {
    const decision = decideRetry({
      errorCategory: "AMBIGUOUS_TIMEOUT",
      attemptCount: 1,
      maxAttempts: 5,
    });
    expect(decision).toEqual({
      shouldRetry: false,
      terminalStatus: "UNKNOWN",
    });
  });

  it("marks PERMANENT, ACCOUNT_RESTRICTED, and exhausted attempts as FAILED", () => {
    expect(
      decideRetry({ errorCategory: "PERMANENT", attemptCount: 1, maxAttempts: 3 }).terminalStatus
    ).toBe("FAILED");
    expect(
      decideRetry({
        errorCategory: "ACCOUNT_RESTRICTED",
        attemptCount: 1,
        maxAttempts: 3,
      }).terminalStatus
    ).toBe("FAILED");
    expect(
      decideRetry({ errorCategory: "TRANSIENT", attemptCount: 3, maxAttempts: 3 }).shouldRetry
    ).toBe(false);
  });

  it("schedules retry using retryAfterSeconds override or exponential backoff", () => {
    const now = Date.now();
    const rate = decideRetry({
      errorCategory: "RATE_LIMITED",
      attemptCount: 1,
      maxAttempts: 3,
      retryAfterSeconds: 10,
    });
    expect(rate.shouldRetry).toBe(true);
    expect(rate.terminalStatus).toBe("RETRY_SCHEDULED");
    expect(rate.nextAttemptAt!.getTime()).toBeGreaterThanOrEqual(now + 9500);
  });

  it("executes tasks with bounded parallelism while preserving result order", async () => {
    let active = 0;
    let peakActive = 0;
    const inputs = [40, 10, 30, 5, 25, 15, 20];

    const outputs = await runWithConcurrency(inputs, 2, async (delayMs) => {
      active++;
      peakActive = Math.max(peakActive, active);
      await new Promise((r) => setTimeout(r, delayMs));
      active--;
      return delayMs * 2;
    });

    expect(peakActive).toBeLessThanOrEqual(2);
    expect(outputs).toEqual([80, 20, 60, 10, 50, 30, 40]);
  });
});

describe("@repo/campaign-worker: dispatchClaimedRecipient lifecycle with mocked boundaries", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("skips opted-out/suppressed recipients cleanly without invoking Meta Cloud API", async () => {
    const updateMock = vi.fn().mockResolvedValue({});
    const sendMock = vi.fn();

    vi.doMock("@repo/database", () => ({
      RecipientStatus: {
        CANCELLED: "CANCELLED",
        QUEUED: "QUEUED",
        SKIPPED: "SKIPPED",
        SUBMITTED: "SUBMITTED",
      },
      prisma: {
        campaign: {
          findUnique: vi.fn().mockResolvedValue({
            id: "camp_1",
            status: "RUNNING",
            isDryRun: false,
            headerMediaUrl: null,
            templateSnapshot: { name: "royal_2026", language: "en", variables: ["1"] },
          }),
          updateMany: vi.fn(),
        },
        contact: {
          findUnique: vi.fn().mockResolvedValue({
            id: "contact_1",
            consentStatus: "OPTED_OUT",
            isSuppressed: true,
            isArchived: false,
          }),
        },
        campaignRecipient: { update: updateMock },
        messageAttempt: { create: vi.fn() },
        $transaction: vi.fn(),
      },
    }));

    vi.doMock("@repo/integrations/whatsapp", () => ({
      sendTemplateViaCloudApi: sendMock,
    }));

    const { dispatchClaimedRecipient } = await import(
      "../../packages/campaign-worker/src/dispatcher"
    );

    const res = await dispatchClaimedRecipient({
      id: "cr_1",
      campaignId: "camp_1",
      contactId: "contact_1",
      recipientPhone: "+919876543210",
      recipientName: "Kavita",
      variableSnapshot: { "1": "Kavita" },
      attemptCount: 1,
      maxAttempts: 3,
    });

    expect(res.finalStatus).toBe("SKIPPED");
    expect(sendMock).not.toHaveBeenCalled();
    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: "SKIPPED" }),
      })
    );
  });

  it("restores QUEUED state and decrements attemptCount when campaign is PAUSED", async () => {
    const updateMock = vi.fn().mockResolvedValue({});

    vi.doMock("@repo/database", () => ({
      RecipientStatus: { QUEUED: "QUEUED", CANCELLED: "CANCELLED", SKIPPED: "SKIPPED" },
      prisma: {
        campaign: {
          findUnique: vi.fn().mockResolvedValue({
            id: "camp_2",
            status: "PAUSED",
            isDryRun: false,
            headerMediaUrl: null,
            templateSnapshot: {},
          }),
        },
        contact: {
          findUnique: vi.fn().mockResolvedValue({
            id: "c_2",
            consentStatus: "OPTED_IN",
            isSuppressed: false,
            isArchived: false,
          }),
        },
        campaignRecipient: { update: updateMock },
      },
    }));

    const { dispatchClaimedRecipient } = await import(
      "../../packages/campaign-worker/src/dispatcher"
    );

    const res = await dispatchClaimedRecipient({
      id: "cr_2",
      campaignId: "camp_2",
      contactId: "c_2",
      recipientPhone: "+919876543210",
      recipientName: "Riya",
      variableSnapshot: {},
      attemptCount: 2,
      maxAttempts: 3,
    });

    expect(res.finalStatus).toBe("QUEUED");
    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: "QUEUED", attemptCount: 1 }),
      })
    );
  });

  it("auto-pauses campaign on ACCOUNT_RESTRICTED provider error", async () => {
    const pauseCampaignMock = vi.fn().mockResolvedValue({ count: 1 });
    const txMock = vi.fn().mockResolvedValue([]);

    vi.doMock("@repo/database", () => ({
      RecipientStatus: { SUBMITTED: "SUBMITTED", FAILED: "FAILED" },
      prisma: {
        campaign: {
          findUnique: vi.fn().mockResolvedValue({
            id: "camp_3",
            status: "RUNNING",
            isDryRun: false,
            headerMediaUrl: null,
            templateSnapshot: { name: "royal_2026", language: "en", variables: ["1"] },
          }),
          updateMany: pauseCampaignMock,
        },
        contact: {
          findUnique: vi.fn().mockResolvedValue({
            id: "c_3",
            consentStatus: "OPTED_IN",
            isSuppressed: false,
            isArchived: false,
          }),
        },
        messageAttempt: { create: vi.fn() },
        campaignRecipient: { update: vi.fn() },
        $transaction: txMock,
      },
    }));

    vi.doMock("@repo/integrations/whatsapp", () => ({
      sendTemplateViaCloudApi: vi.fn().mockResolvedValue({
        ok: false,
        isMock: false,
        httpStatus: 400,
        errorCategory: "ACCOUNT_RESTRICTED",
        errorCode: "131031",
        errorMessage: "Account restricted",
      }),
    }));

    const { dispatchClaimedRecipient } = await import(
      "../../packages/campaign-worker/src/dispatcher"
    );

    const res = await dispatchClaimedRecipient({
      id: "cr_3",
      campaignId: "camp_3",
      contactId: "c_3",
      recipientPhone: "+919876543210",
      recipientName: "Tara",
      variableSnapshot: { "1": "Tara" },
      attemptCount: 1,
      maxAttempts: 3,
    });

    expect(res.finalStatus).toBe("FAILED");
    expect(pauseCampaignMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "camp_3", status: "RUNNING" },
        data: { status: "PAUSED" },
      })
    );
    expect(txMock).toHaveBeenCalledTimes(1);
  });
});
