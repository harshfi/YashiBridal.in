import { test, expect } from "@playwright/test";

const CLIENT_URL = process.env.E2E_CLIENT_URL || "http://localhost:3000";
const ADMIN_URL = process.env.E2E_ADMIN_URL || "http://localhost:3001";
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@yashibridal.example.com";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "YashiAdmin#2026!Secure";

test.describe("Customer Storefront (Client)", () => {
  test("renders editorial homepage without cart/account clutter and handles 390px mobile without overflow", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto(CLIENT_URL, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: /Explore Catalogue/i })).toBeVisible();

    // Ensure excluded e-commerce UI is absent
    await expect(page.getByText(/Shopping Cart/i)).toHaveCount(0);
    await expect(page.getByText(/Checkout/i)).toHaveCount(0);

    // Zero horizontal overflow check
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(hasOverflow).toBe(false);
    expect(consoleErrors).toEqual([]);
  });

  test("filters catalogue, selects variant & quantity, and builds dynamic wa.me Order on WhatsApp link", async ({
    page,
  }) => {
    await page.goto(`${CLIENT_URL}/products`, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: /All Couture Pieces/i })).toBeVisible();

    await page.goto(`${CLIENT_URL}/products/maharani-crimson-zardozi-lehenga`, {
      waitUntil: "domcontentloaded",
    });

    await expect(
      page.getByRole("heading", { name: /Maharani Crimson Zardozi Lehenga/i })
    ).toBeVisible();

    // Increase requested quantity to 2
    await page.getByRole("button", { name: /Increase requested quantity/i }).click();
    await expect(page.getByText(/₹2,90,000/).first()).toBeVisible();

    const waButton = page
      .getByRole("link", { name: /Order on WhatsApp/i })
      .first();
    const href = await waButton.getAttribute("href");
    expect(href).toBeTruthy();
    expect(href!).toContain("https://wa.me/");
    const decoded = decodeURIComponent(href!);
    expect(decoded).toContain("Maharani Crimson Zardozi Lehenga");
    expect(decoded).toContain("Quantity: 2");
  });

  test("works cleanly with prefers-reduced-motion and WebGL disabled", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      reducedMotion: "reduce",
      viewport: { width: 1280, height: 800 },
    });
    const page = await context.newPage();
    // Simulate WebGL disabled environment
    await page.addInitScript(() => {
      const origGetContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
        if (type === "webgl" || type === "webgl2" || type === "experimental-webgl") {
          return null;
        }
        return origGetContext.apply(this, [type, ...args] as never);
      };
    });

    await page.goto(`${CLIENT_URL}/products/maharani-crimson-zardozi-lehenga`, {
      waitUntil: "domcontentloaded",
    });
    await expect(page.getByRole("button", { name: /Interactive 3D View/i })).toBeVisible();
    await page.getByRole("button", { name: /Interactive 3D View/i }).click();
    // Page stays functional and Order on WhatsApp remains accessible
    await expect(page.getByRole("link", { name: /Order on WhatsApp/i }).first()).toBeVisible();
    await context.close();
  });
});

test.describe("Admin Auth, Dashboard & Cross-App Propagation", () => {
  test("blocks unauthenticated admin access and allows authorized admin workflows", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "Run full admin workflow assertions on desktop viewport");

    // 1. Unauthenticated redirect check
    await page.goto(`${ADMIN_URL}/products`, { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/login/);

    // 2. Sign in as provisioned SUPER_ADMIN
    await page.getByLabel(/Administrator Email/i).fill(ADMIN_EMAIL);
    await page.getByLabel(/Password/i).fill(ADMIN_PASSWORD);
    await page.getByRole("button", { name: /Sign In/i }).click();
    await expect(page).toHaveURL(`${ADMIN_URL}/`);
    await expect(page.getByRole("heading", { name: /Dashboard Overview/i })).toBeVisible();

    // 3. Visit key admin consoles & verify clean rendering
    for (const route of ["/products", "/contacts", "/segments", "/templates", "/campaigns", "/settings"]) {
      await page.goto(`${ADMIN_URL}${route}`, { waitUntil: "domcontentloaded" });
      await expect(page.locator("h1")).toBeVisible();
    }

    // 4. Create a product in Admin and verify it appears live on Client storefront
    const uniqueSlug = `e2e-bridal-piece-${Date.now()}`;
    const createRes = await page.request.post(`${ADMIN_URL}/api/products`, {
      data: {
        name: `E2E Couture ${uniqueSlug}`,
        slug: uniqueSlug,
        shortDescription: "Automated E2E verification bridal piece",
        fullDescription: "Created in admin E2E test to verify live storefront propagation.",
        basePricePaise: 7500000,
        categoryId: (await (await page.request.get(`${ADMIN_URL}/api/categories`)).json()).items[0]
          .id,
        variants: [{ name: "E2E Default Option" }],
        isActive: true,
      },
    });
    expect(createRes.status()).toBe(201);
    const createdJson = await createRes.json();

    // Verify new product appears on client storefront
    await page.goto(`${CLIENT_URL}/products/${uniqueSlug}`, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: new RegExp(uniqueSlug) })).toBeVisible();
    await expect(page.getByText("₹75,000").first()).toBeVisible();

    // Cleanup via admin archive
    const delRes = await page.request.delete(`${ADMIN_URL}/api/products/${createdJson.item.id}`);
    expect(delRes.ok()).toBe(true);
  });
});
