import { PUBLIC_COMMERCE_PAUSED } from "../src/config/commerce-visibility";
import { expect, test } from "@playwright/test";

const VIEWPORTS = [
  { width: 320, height: 900, label: "400% reflow equivalent" },
  { width: 360, height: 900, label: "small mobile" },
  { width: 390, height: 900, label: "mobile" },
  { width: 768, height: 900, label: "tablet" },
  { width: 1024, height: 768, label: "200% reflow equivalent" },
  { width: 1440, height: 900, label: "desktop" },
] as const;

async function expectNoHorizontalOverflow(page: import("@playwright/test").Page) {
  const geometry = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
  }));
  expect(geometry.document).toBeLessThanOrEqual(geometry.viewport + 1);
}

test.describe("simple LP, story, and mail contact", () => {
  test("LP reflows from 320 to 1440 and keeps the primary action visible", async ({ page }) => {
    for (const viewport of VIEWPORTS) {
      await page.setViewportSize(viewport);
      await page.goto("/safety-ai", { waitUntil: "domcontentloaded" });
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        "安全情報を、現場で使える行動へ。",
      );
      await expect(page.locator("[data-lp-section]")).toHaveCount(4);
      await expect(page.locator('[data-lp-section="available"]')).toHaveCount(1);
      await expect(page.locator('[data-lp-section="customize"]')).toHaveCount(1);
      await expect(page.locator('[data-lp-section="learn"]')).toHaveCount(1);
      await expect(page.locator('[data-lp-section="hero"] nav a')).toHaveCount(3);
      await expect(page.locator('article[data-simple-safety-ai-lp] [role="alert"]')).toHaveCount(0);
      await expect(page.getByRole("link", { name: "WBGTを見る", exact: true })).toBeVisible();
      await expectNoHorizontalOverflow(page);
    }
  });

  test("landscape, keyboard, reduced motion, and forced colors keep the LP usable", async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await page.emulateMedia({ reducedMotion: "reduce", forcedColors: "active" });
    await page.goto("/safety-ai", { waitUntil: "domcontentloaded" });
    const primary = page.getByRole("link", { name: "WBGTを見る", exact: true });
    await primary.focus();
    await expect(primary).toBeFocused();
    await expect(primary).toBeVisible();
    expect(
      await page.evaluate(
        () =>
          matchMedia("(prefers-reduced-motion: reduce)").matches &&
          matchMedia("(forced-colors: active)").matches,
      ),
    ).toBe(true);
    await expectNoHorizontalOverflow(page);
  });

  test("story presents the approved origin without personal identity or unsupported career claims", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.goto("/about/project-story", { waitUntil: "domcontentloaded" });
    await expect(page.locator("[data-story-copy] p")).toHaveCount(4);
    await expect(page.getByText("私は、死亡事故で同僚を失いました。この経験が、現場の安全に関わる取り組みを続ける背景にあります。", { exact: true })).toBeVisible();
    await expect(page.getByText(/定型的な作業の負担を減らし/)).toBeVisible();
    await expect(page.getByText(/防げたかもしれない/)).toHaveCount(0);
    const body = await page.locator("body").innerText();
    for (const term of [
      "一級土木施工管理技士",
      "日商簿記2級",
      "現場別気象警報・熱中症通知システム",
      "安全eラーニングシステム",
      "年間表彰",
      "なぜ個人で",
    ]) {
      expect(body).not.toContain(term);
    }
    await expectNoHorizontalOverflow(page);
  });

  test("automation first view shows the scope and a consultation action", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto("/services/automation", { waitUntil: "domcontentloaded" });
    if (PUBLIC_COMMERCE_PAUSED) {
      await expect(page).toHaveURL("/");
      await expect(page.locator("[data-automation-service]")).toHaveCount(0);
      return;
    }
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "業務自動化の外注・業務委託",
    );
    await expect(page.getByRole("heading", { name: "料金の目安" })).toBeVisible();
    await expect(page.locator("#overview [data-primary-action]")).toHaveCount(1);
    await expect(page.locator('#overview [role="alert"]')).toHaveCount(0);
    await expect(page.locator("#pricing li")).toHaveCount(1);
    await expect(page.locator("#model-cases li")).toHaveCount(5);
    await expect(page.locator("#model-cases details")).toHaveCount(0);
    await expectNoHorizontalOverflow(page);
  });

  test("legacy contact drafts redirect without forwarding query text", async ({ page, request }) => {
    const response = await request.get("/contact/automation-email/draft?message=must-not-be-read", { maxRedirects: 0 });
    if (PUBLIC_COMMERCE_PAUSED) {
      expect(response.status()).toBe(307);
      expect(new URL(response.headers().location, response.url()).href).toBe(new URL("/", response.url()).href);
      await page.goto("/contact/automation-email");
      await expect(page).toHaveURL("/");
      return;
    }
    expect(response.status()).toBe(303);
    expect(response.headers()["cache-control"]).toContain("no-store");
    expect(response.headers().location).toMatch(/\/contact\?category=automation$/);
    await page.goto("/contact/automation-email", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("radio", { name: "自動化・業務委託" })).toBeChecked();
  });

  test("JavaScript-disabled pages retain text, links, and the email fallback", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(new URL("/safety-ai", baseURL).toString(), {
      waitUntil: "domcontentloaded",
    });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: "WBGTを見る" }).first()).toBeVisible();

    await page.goto(new URL(PUBLIC_COMMERCE_PAUSED ? "/contact" : "/contact/automation-email", baseURL).toString(), {
      waitUntil: "domcontentloaded",
    });
    await expect(page.getByText(/フォームを利用するにはJavaScriptを有効に/)).toBeVisible();
    await expect(page.getByRole("link", { name: "safe-ai-playwright-never-send@gmail.com" })).toHaveAttribute("href", "mailto:safe-ai-playwright-never-send@gmail.com");
    await context.close();
  });

  test("the LP remains actionable if the Chihuahua image fails", async ({ page }) => {
    await page.route("**/mascot/mascot-pointing.webp", (route) => route.abort());
    await page.goto("/safety-ai", { waitUntil: "domcontentloaded" });
    await expect(
      page.getByRole("img", { name: "次に使う機能を案内するチワワ" }),
    ).toBeAttached();
    await expect(page.getByRole("link", { name: "WBGTを見る", exact: true })).toBeVisible();
  });
});
