import { PUBLIC_COMMERCE_PAUSED } from "../src/config/commerce-visibility";
import { expect, test, type Page } from "@playwright/test";

test.use({ contextOptions: { reducedMotion: "reduce" } });

const contactRoute = PUBLIC_COMMERCE_PAUSED ? "/contact?category=other" : "/contact?category=automation";
const VISUAL_ROUTES = [
  "/",
  "/chatbot",
  "/chemical-ra",
  "/accident-news",
  "/laws",
  contactRoute,
  "/goods",
  "/training/safety-seminars",
  "/materials/safety-images",
  "/accidents-analytics",
] as const;

const HOME_SERVICE_HREFS = ["/chatbot", "/chemical-ra", "/fatal-accidents"] as const;

function routePrimaryAction(page: Page, route: string) {
  if (route === "/") {
    return page
      .locator("[data-home-lp]")
      .locator('[data-home-strength="law-chat"][href="/chatbot"]');
  }
  if (route === contactRoute) {
    return page.getByRole("button", { name: "内容を確認する" });
  }
  return page.locator("main [data-primary-action], main a[href], main button").first();
}

test("1280pxを400%拡大した相当幅（320 CSS px）でも主要画面がリフローする", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });

  for (const route of VISUAL_ROUTES) {
    const response = await page.goto(route, { waitUntil: "domcontentloaded" });
    expect(response?.status(), route).toBe(200);
    await expect(page.locator("main h1").first(), route).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
      `${route} horizontal overflow`,
    ).toBeLessThanOrEqual(2);
  }
});

test("ホームは現場の道具への入口と控えめなチワワで、熱中症キャンペーンを表示しない", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/", { waitUntil: "domcontentloaded" });

  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "朝礼・作業前",
    }),
  ).toBeVisible();
  await expect(
    page.locator("[data-home-strength=law-chat] img"),
  ).toBeVisible();
  await expect(
    page.locator("[data-home-lp]"),
  ).toBeVisible();

  const serviceLinks = page.locator(
    '[data-home-strength]',
  );
  await expect(serviceLinks).toHaveCount(HOME_SERVICE_HREFS.length);
  await expect
    .poll(async () =>
      serviceLinks.evaluateAll((links) =>
        links.map((link) => link.getAttribute("href")),
      ),
    )
    .toEqual([...HOME_SERVICE_HREFS]);
  await expect(page.locator('[data-home-section="heat"]')).toHaveCount(0);
  await expect(page.locator("[data-home-heat-slide-deck]")).toHaveCount(0);
  await expect(
    page.locator('main a[href="/heat-illness-prevention/slides"]'),
  ).toHaveCount(0);
});

test("追加画像には代替テキストがあり、主要画像の表示領域が確保される", async ({
  page,
}) => {
  for (const { route, imageSelector } of [
    {
      route: "/",
      imageSelector: '[data-home-strength=law-chat] img',
    },
    {
      route: "/materials/safety-images",
      imageSelector: 'img[alt*="安全AIポータル作成イラスト"]',
    },
  ] as const) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(route, { waitUntil: "domcontentloaded" });
    const visibleImage = page.locator(`${imageSelector}:visible`).first();
    await expect(visibleImage, route).toBeVisible();
    await visibleImage.scrollIntoViewIfNeeded();
    await expect(visibleImage).toHaveJSProperty("complete", true);
    await expect.poll(() => visibleImage.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
    await expect(page.locator("main img:not([alt])"), route).toHaveCount(0);
    const imageMetrics = await visibleImage.evaluate((image) => {
        const rect = image.getBoundingClientRect();
        return {
          alt: image.getAttribute("alt"),
          width: rect.width,
          height: rect.height,
        };
      });
    if (route === "/") {
      await expect(visibleImage).toHaveAttribute("alt", "");
    } else {
      expect(imageMetrics.alt?.trim().length ?? 0, route).toBeGreaterThan(0);
    }
    expect(imageMetrics.width, route).toBeGreaterThanOrEqual(route === "/" ? 44 : 100);
    expect(imageMetrics.height, route).toBeGreaterThanOrEqual(route === "/" ? 44 : 100);
  }

  await page.goto("/services/automation", { waitUntil: "domcontentloaded" });
  const automationMascot = page.locator(
    '[data-automation-service] [data-feature-mascot-companion="calendar-plan"] img',
  );
  await expect(automationMascot).toHaveCount(0);
  if (PUBLIC_COMMERCE_PAUSED) {
    await expect(page).toHaveURL("/");
    await expect(page.locator("#pricing")).toHaveCount(0);
    return;
  }
  await expect(page.locator("#pricing li")).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "料金の目安" })).toBeVisible();
  await expect(page.locator("#overview [data-primary-action]")).toBeVisible();
});

test("forced colorsでも見出しと主操作が残る", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    forcedColors: "active",
    viewport: { width: 390, height: 844 },
    locale: "ja-JP",
  });
  const page = await context.newPage();

  for (const route of [
    "/",
    contactRoute,
    "/materials/safety-images",
  ]) {
    await page.goto(route, { waitUntil: "domcontentloaded" });
    await expect(page.locator("main h1").first(), route).toBeVisible();
    await expect(routePrimaryAction(page, route), route).toBeVisible();
  }

  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(
    page.getByRole("heading", { name: "朝礼・作業前" }),
  ).toBeVisible();
  await expect(
    page.locator("[data-home-strength]"),
  ).toHaveCount(3);
  await expect(page.locator('[data-home-section="heat"]')).toHaveCount(0);
  await context.close();
});

test("ホームの主要導線はキーボードで開ける", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/", { waitUntil: "domcontentloaded" });

  const primary = page
    .locator("[data-home-lp]")
    .locator('[data-home-strength="law-chat"][href="/chatbot"]');
  await primary.focus();
  await expect(primary).toBeFocused();
  await Promise.all([page.waitForURL("**/chatbot"), page.keyboard.press("Enter")]);
  await expect(page.locator("main h1").first()).toBeVisible();
});

test("モバイルメニューは標準detailsで開き、Escapeと表示支援を維持する", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/", { waitUntil: "domcontentloaded" });

  const details = page.locator("details[data-mobile-site-menu]");
  const trigger = details.locator(
    'summary[aria-controls="mobile-site-menu"]',
  );
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(details).toHaveAttribute("open", "");
  await expect(details.getByRole("link", { name: "今日の安全", exact: true })).toBeFocused();

  const menu = page.getByRole("region", {
    name: "サイトメニュー。Escキーで閉じます",
  });
  const displaySettings = menu.getByText("表示設定", { exact: true });
  await displaySettings.click();
  const largeText = menu.getByRole("button", { name: "文字大", exact: true });
  await largeText.click();
  await expect(largeText).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("html")).toHaveClass(/large-font/);

  await page.keyboard.press("Escape");
  await expect(details).not.toHaveAttribute("open", "");
  await expect(trigger).toBeFocused();
});
