import { expect, test } from "@playwright/test";

const HOME_MASCOT_SELECTOR = '[data-home-strength=law-chat] img';

test.describe("チワワが案内するコンパクトホーム", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("320〜1440pxと200%・400%相当幅でチワワと現場の道具を横にはみ出さず表示する", async ({ page }) => {
    for (const width of [320, 390, 720, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");

      const mascot = page.locator(HOME_MASCOT_SELECTOR).first();
      await expect(mascot).toBeVisible();
      await expect(mascot).toHaveJSProperty("complete", true);
      await expect.poll(() => mascot.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
      // The approved mobile order places the optional mascot after direct tool links.
      await mascot.scrollIntoViewIfNeeded();
      const box = await mascot.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.width).toBeGreaterThan(0);
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width);
      const services = page.locator("#tools");
      await expect(services.locator("[data-home-strength]")).toHaveCount(3);
      expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
    }
  });

  test("keyboard、forced colors、reduced motionでも主操作を利用できる", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
    await page.goto("/");
    expect(await page.evaluate(() => matchMedia("(forced-colors: active)").matches)).toBe(true);
    expect(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches)).toBe(true);

    const mascotTools = page.locator("[data-home-lp]");
    const primaryAction = mascotTools.locator('[data-home-strength="law-chat"][href="/chatbot"]');
    await expect(primaryAction).toBeVisible();
    await primaryAction.focus();
    await expect(primaryAction).toBeFocused();
    const chemicalAction = mascotTools.getByRole("navigation", { name: "主な機能" })
      .getByRole("link", { name: "化学物質の危険を調べる" });
    await expect(chemicalAction).toHaveAttribute("href", "/chemical-ra");
    await chemicalAction.focus();
    await expect(chemicalAction).toBeFocused();
    const netisAction = page.getByRole("link", { name: "すべての機能を見る", exact: true });
    await netisAction.focus();
    await expect(netisAction).toBeFocused();
    await primaryAction.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/chatbot$/);
    await expect(page.getByLabel("質問入力")).toBeVisible();
  });

  test("画像読み込み失敗時も案内文と現場の道具への通常リンクを残す", async ({ page }) => {
    await page.route("**/*", (route) => route.request().resourceType() === "image" ? route.abort() : route.continue());
    await page.goto("/");

    const mascot = page.locator(HOME_MASCOT_SELECTOR).first();
    await expect(mascot).toHaveJSProperty("complete", true);
    await expect(mascot).toHaveJSProperty("naturalWidth", 0);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "朝礼・作業前",
      }),
    ).toBeVisible();
    const services = page.locator("#tools");
    await expect(services.locator("[data-home-strength]")).toHaveCount(3);
    const primaryAction = page.locator("[data-home-lp]").locator('[data-home-strength="law-chat"][href="/chatbot"]');
    await primaryAction.click();
    await expect(page).toHaveURL(/\/chatbot$/);
    await expect(page.getByLabel("質問入力")).toBeVisible();
  });

  test("通常の動き設定でも、初期表示は静止画と直接リンクで使える", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const stripRequests: string[] = [];
    page.on("request", (request) => {
      if (/\/mascot\/anzen-wanko-v1\/(idle|waving|activework|review)\.webp/.test(request.url())) {
        stripRequests.push(request.url());
      }
    });
    await page.goto("/");
    await expect(page.locator(HOME_MASCOT_SELECTOR)).toBeVisible();
    await expect(page.locator("[data-pet-strip]")).toHaveCount(0);
    expect(stripRequests).toEqual([]);
  });

  test("JavaScript無効でもチワワの説明と主操作を利用できる", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, javaScriptEnabled: false, reducedMotion: "reduce", viewport: { width: 390, height: 900 } });
    try {
      const page = await context.newPage();
      await page.goto("/");
      await expect(page.locator(HOME_MASCOT_SELECTOR).first()).toBeVisible();
      await expect(page.locator(HOME_MASCOT_SELECTOR)).toHaveJSProperty("complete", true);
      await expect.poll(() => page.locator(HOME_MASCOT_SELECTOR).evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
      await expect(
        page.getByRole("heading", {
          level: 1,
          name: "朝礼・作業前",
        }),
      ).toBeVisible();
      await expect(page.locator("[data-home-lp] [data-home-strength]")).toHaveCount(3);
      await expect(page.locator("#tools [data-home-strength]")).toHaveCount(3);
      const fallbackNav = page.getByRole("navigation", { name: "JavaScriptなしで利用できる機能" });
      await expect(fallbackNav.getByRole("link", { name: "安衛法AI", exact: true })).toHaveAttribute("href", "/chatbot");
      await expect(fallbackNav.getByRole("link", { name: "化学物質RA", exact: true })).toHaveAttribute("href", "/chemical-ra");
      await expect(page.locator('[data-home-section="heat"]')).toHaveCount(0);
    } finally {
      await context.close();
    }
  });
});
