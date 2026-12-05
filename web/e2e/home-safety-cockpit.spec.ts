import { expect, test } from "@playwright/test";

const MAIN_ROUTES = [
  "/chatbot",
  "/chemical-ra",
  "/accident-news",
  "/laws",
  "/contact/automation-email",
  "/goods",
  "/training/safety-seminars",
  "/materials/safety-images",
  "/accidents-analytics",
] as const;

test.describe("新しい安全AIポータルのホーム", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("PCで主要機能と朝礼・作業前の道具を表示する", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    const heroHeading = page.getByRole("heading", { level: 1 });
    await expect(heroHeading).toHaveText("現場の道具");
    await expect(
      page.getByRole("heading", {
        level: 2,
        name: "朝礼・作業前",
      }),
    ).toBeVisible();
    await expect(page.getByText("今日の熱中症リスク")).toHaveCount(0);

    const heroMascot = page.locator("[data-home-strength=law-chat] img");
    await expect(heroMascot).toBeVisible();
    await expect(heroMascot).toHaveJSProperty("complete", true);
    await expect.poll(() => heroMascot.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);

    const mainCards = page
      .locator('#tools a[data-lp-tool]');
    await expect(mainCards).toHaveCount(9);
    const cardHrefs = await mainCards.evaluateAll((links) =>
      links.map((link) => link.getAttribute("href")),
    );
    expect(cardHrefs).toEqual(["/chemical-database", "/law-search", "/laws", "/accident-news", "/accidents-analytics", "/tools/construction-calculators", "/goods", "/training/safety-seminars", "/materials/safety-images"]);
  });

  test("スマホで横にはみ出さず、季節機能を固定ナビから外す", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    await expect(
      page.getByRole("heading", { level: 1 }),
    ).toHaveText("現場の道具");
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      ),
    ).toBe(0);
    const mobileNavigation = page.getByRole("navigation", {
      name: "モバイル ボトムナビゲーション",
    });
    await expect(
      mobileNavigation.getByRole("link", { name: /化学RA/u }),
    ).toBeVisible();
    await expect(
      mobileNavigation.getByRole("link", { name: /熱中症/u }),
    ).toHaveCount(0);
  });

  test("主機能の公開先はすべて応答し、試験ライブラリは公開しない", async ({
    request,
  }) => {
    for (const route of MAIN_ROUTES) {
      const response = await request.get(route);
      expect(response.status(), route).toBe(200);
    }
    const netis = await request.get("/resources/netis-safety");
    expect(netis.status()).toBe(200);
    const exams = await request.get("/e-learning/exams");
    expect(exams.status()).toBe(404);
  });
});
