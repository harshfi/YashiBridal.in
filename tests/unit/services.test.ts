import crypto from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildSegmentWhereInput } from "@repo/services";

describe("@repo/services: contact segment filter query compiler", () => {
  it("builds safe Prisma filters excluding archived and suppressed contacts by default", () => {
    const where = buildSegmentWhereInput({
      consentStatuses: ["OPTED_IN"],
      tagIds: ["tag_vip"],
      cities: ["Jaipur"],
      engagedCampaignId: "camp_1",
    });

    expect(where).toMatchObject({
      isArchived: false,
      isSuppressed: false,
      consentStatus: { in: ["OPTED_IN"] },
      tags: { some: { tagId: { in: ["tag_vip"] } } },
      city: { in: ["Jaipur"] },
      campaignRecipients: {
        some: {
          campaignId: "camp_1",
          status: { in: ["DELIVERED", "READ"] },
        },
      },
    });
  });

  it("allows suppressed inclusion only when excludeSuppressed is explicitly false", () => {
    const where = buildSegmentWhereInput({ excludeSuppressed: false });
    expect(where.isArchived).toBe(false);
    expect("isSuppressed" in where).toBe(false);
  });
});

describe("@repo/services: fuzzy search, product backfill, archival guard & webhooks", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("ranks typo-tolerant searches (e.g. 'lehanga', 'banarsi') via Damerau-Levenshtein scoring", async () => {
    const mockProducts = [
      {
        id: "p1",
        slug: "maharani-crimson-lehenga",
        name: "Maharani Crimson Lehenga",
        shortDescription: "Bridal raw silk lehenga",
        fullDescription: "Hand-embroidered bridal couture lehenga in Jaipur.",
        basePricePaise: 14500000,
        originalPricePaise: null,
        isFeatured: true,
        createdAt: new Date("2026-01-02T00:00:00Z"),
        attributes: { Color: "Crimson", Fabric: "Raw Silk", Craft: "Hand Zardozi" },
        specifications: { Fabric: "Raw Silk" },
        category: { id: "c1", name: "Bridal Lehengas", slug: "bridal-lehengas" },
        images: [],
        variants: [{ id: "v1", name: "Crimson", sku: "YB-001", attributes: {} }],
        model3d: null,
        collections: [{ collection: { id: "col1", name: "Royal Zardozi 2026", slug: "royal-zardozi-2026" } }],
      },
      {
        id: "p2",
        slug: "kashi-gold-banarasi-saree",
        name: "Kashi Gold Banarasi Saree",
        shortDescription: "Pure katan silk saree",
        fullDescription: "Varanasi handloom weave saree.",
        basePricePaise: 5450000,
        originalPricePaise: null,
        isFeatured: true,
        createdAt: new Date("2026-01-03T00:00:00Z"),
        attributes: { Color: "Vermilion Gold", Fabric: "Katan Silk", Craft: "Kadhua Handloom" },
        specifications: { Fabric: "Katan Silk" },
        category: { id: "c2", name: "Banarasi Sarees", slug: "banarasi-sarees" },
        images: [],
        variants: [{ id: "v2", name: "Vermilion", sku: "YB-002", attributes: {} }],
        model3d: null,
        collections: [],
      },
    ];

    vi.doMock("@repo/database", () => ({
      Prisma: {},
      prisma: {
        product: {
          findMany: vi.fn().mockResolvedValue(mockProducts),
          count: vi.fn(),
        },
        category: {
          findMany: vi.fn().mockResolvedValue([
            { id: "c1", name: "Bridal Lehengas", slug: "bridal-lehengas", _count: { products: 3 } },
          ]),
        },
        collection: {
          findMany: vi.fn().mockResolvedValue([
            { id: "col1", name: "Royal Zardozi 2026", slug: "royal-zardozi-2026" },
          ]),
        },
      },
    }));

    const { listPublicProducts, searchCatalogueAutocomplete } = await import(
      "../../packages/services/src/product.service"
    );

    const searchTypo = await listPublicProducts({ search: "lehanga" });
    expect(searchTypo.total).toBe(1);
    expect(searchTypo.items[0]!.slug).toBe("maharani-crimson-lehenga");

    const autocomplete = await searchCatalogueAutocomplete("zardzi");
    expect(autocomplete.products[0]!.slug).toBe("maharani-crimson-lehenga");
    expect(autocomplete.collections[0]!.slug).toBe("royal-zardozi-2026");
  });

  it("backfills PDP related items up to 6 from complementary categories", async () => {
    const findFirstMock = vi.fn().mockResolvedValue({
      id: "p_main",
      slug: "main-gown",
      categoryId: "cat_gowns",
      category: { id: "cat_gowns", name: "Reception Gowns", slug: "reception-gowns" },
      images: [],
      variants: [],
      model3d: null,
      collections: [],
    });
    const findManyMock = vi
      .fn()
      .mockResolvedValueOnce([{ id: "p_same_1", slug: "same-1" }])
      .mockResolvedValueOnce([
        { id: "p_comp_1", slug: "comp-1" },
        { id: "p_comp_2", slug: "comp-2" },
        { id: "p_comp_3", slug: "comp-3" },
        { id: "p_comp_4", slug: "comp-4" },
        { id: "p_comp_5", slug: "comp-5" },
      ]);

    vi.doMock("@repo/database", () => ({
      Prisma: {},
      prisma: { product: { findFirst: findFirstMock, findMany: findManyMock } },
    }));

    const { getPublicProductBySlug } = await import(
      "../../packages/services/src/product.service"
    );

    const res = await getPublicProductBySlug("main-gown");
    expect(res?.related).toHaveLength(6);
    expect(findManyMock).toHaveBeenCalledTimes(2);
  });

  it("blocks archiving a category that still contains active products", async () => {
    vi.doMock("@repo/database", () => ({
      prisma: { product: { count: vi.fn().mockResolvedValue(2) } },
    }));

    const { archiveCategory } = await import("../../packages/services/src/category.service");

    await expect(
      archiveCategory("cat_1", { id: "admin_1", email: "owner@example.com" })
    ).rejects.toThrow(/Cannot archive category while 2 active product/);
  });

  it("deduplicates duplicate webhook events and guards monotonic status order", async () => {
    const recipientUpdateMock = vi.fn().mockResolvedValue({});
    const webhookCreateMock = vi.fn().mockResolvedValue({ id: "wh_1" });
    const webhookUpdateMock = vi.fn().mockResolvedValue({});

    const stId = "wamid.xyz";
    const status = "delivered";
    const ts = "1700000000";
    const expectedKey = crypto
      .createHash("sha256")
      .update(`status:${stId}:${status}:${ts}`)
      .digest("hex");

    const findUniqueWebhookMock = vi
      .fn()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: "wh_1", dedupeKey: expectedKey });

    vi.doMock("@repo/database", () => ({
      Prisma: {},
      MessageDeliveryStatus: { SENT: "SENT", DELIVERED: "DELIVERED", READ: "READ", FAILED: "FAILED" },
      MessageDirection: { INBOUND: "INBOUND", OUTBOUND: "OUTBOUND" },
      RecipientStatus: { SENT: "SENT", DELIVERED: "DELIVERED", READ: "READ", FAILED: "FAILED" },
      WebhookProcessingStatus: { RECEIVED: "RECEIVED", PROCESSED: "PROCESSED", FAILED: "FAILED" },
      prisma: {
        webhookEvent: {
          findUnique: findUniqueWebhookMock,
          create: webhookCreateMock,
          update: webhookUpdateMock,
        },
        campaignRecipient: {
          findUnique: vi.fn().mockResolvedValue({
            id: "cr_1",
            status: "READ", // Already ahead of DELIVERED -> must not regress
            sentAt: null,
            deliveredAt: null,
            readAt: new Date(),
          }),
          update: recipientUpdateMock,
        },
        message: { findFirst: vi.fn().mockResolvedValue(null), updateMany: vi.fn() },
      },
    }));

    const { processWhatsAppWebhookPayload } = await import(
      "../../packages/services/src/message.service"
    );

    const payload = {
      entry: [{ changes: [{ value: { statuses: [{ id: stId, status, timestamp: ts }] } }] }],
    };

    const first = await processWhatsAppWebhookPayload(payload);
    expect(first.processedEvents).toBe(1);
    expect(recipientUpdateMock).not.toHaveBeenCalled();

    const second = await processWhatsAppWebhookPayload(payload);
    expect(second.skippedDuplicates).toBe(1);
    expect(second.processedEvents).toBe(0);
  });
});
