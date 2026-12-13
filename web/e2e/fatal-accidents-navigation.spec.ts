import { expect, test } from "@playwright/test";

const rows = "[data-fatal-accidents-results] > li";
const detail = 'a[href^="/fatal-accidents/"]';

test("トップから事故速報を開き、掲載判定の日時と記事の公表日時を区別できる", async ({ page }) => {
  await page.goto("/");
  const news = page.locator('[data-lp-news="accident"]');
  await news.getByRole("link", { name: "事故速報" }).click();
  const region = page.getByRole("region", { name: "直近の報道" });
  const period = region.locator("[data-report-period]");
  await expect(period).toContainText("公表");
  const checked = Date.parse((await period.locator("time").getAttribute("datetime"))!);
  expect(Number.isFinite(checked)).toBe(true);
  const times = await region.locator("li time").evaluateAll((els) =>
    els.map((el) => Date.parse(el.getAttribute("datetime")!)),
  );
  expect(times).toEqual([...times].sort((a, b) => b - a));
  for (const time of times) {
    expect(time).toBeLessThanOrEqual(checked);
    expect(checked - time).toBeLessThanOrEqual(14 * 86_400_000);
  }
  if (!times.length) await expect(region.locator("h2 + p")).toContainText("事故の有無は判断できません");
  await page.getByRole("navigation", { name: "事故情報ナビ" })
    .getByRole("link", { name: "死亡事故データベース" }).click();
  await expect(page.locator(rows).first()).toBeVisible();
});

test("本文のない記録は説明をまとめ、似た事例でも起因物を比較できる", async ({ page }) => {
  await page.goto("/fatal-accidents?year=2024");
  await expect(page.locator(rows)).toHaveCount(30);
  await expect(page.getByRole("region", { name: "検索結果" })).toContainText("本文なし");
  await expect(page.locator(rows).filter({ hasText: "この収録データに発生状況の本文はありません。" })).toHaveCount(0);
  await expect(page.locator(rows).locator(detail)).toHaveCount(0);
  await page.locator(rows).first().getByRole("link", { name: /似た事例/ }).click();
  const panel = page.getByRole("region", { name: "選択した事例と似た事例" });
  await expect(panel.locator("li").first()).toBeVisible();
  for (const row of await panel.locator("li").all()) {
    await expect(row).toContainText("起因物");
    await expect(row).not.toContainText("発生状況の本文はありません");
  }
  await expect(panel.locator(detail)).toHaveCount(0);
});

test("JavaScriptなしでもトップから絞り込み、ページ移動、類似事例と出典の確認ができる", async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 800 } });
  try {
    await page.goto("/");
    await page.getByRole("link", { name: "事故の例をさがす" }).click();
    await expect(page.locator(rows).first()).toBeVisible();
    await expect(page.getByRole("button", { name: /印刷/ })).toHaveCount(0);
    await page.getByRole("combobox", { name: "年", exact: true }).selectOption("2023");
    await page.getByRole("button", { name: "検索", exact: true }).click();
    await page.getByRole("link", { name: /次の30件/ }).click();
    await expect(page).toHaveURL(/year=2023&page=2/);
    const row = page.locator(rows).filter({ has: page.locator(detail) }).first();
    const path = await row.locator(detail).getAttribute("href");
    await row.getByRole("link", { name: /似た事例/ }).click();
    const panel = page.getByRole("region", { name: "選択した事例と似た事例" });
    await expect(panel.locator(detail).first()).toHaveAttribute("href", path!);
    await panel.locator(detail).first().click();
    await expect(page.getByRole("heading", { name: "災害の発生状況" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "出典", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(path!.split("/").pop()!);
  } finally {
    await page.close();
  }
});

test("印刷用の事例はスマホでも出典URLまで画面幅に収まり、掲載順が分かる", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const path of ["/fatal-accidents/print", "/fatal-accidents/print?year=2024"]) {
    await page.goto(path);
    const main = page.locator("main");
    await expect(main).toContainText("本文がある事例を優先");
    await expect(main).not.toContainText("全件（新しい順）");
    await expect(main).not.toContainText("この収録データに発生状況の本文はありません。");
    await expect(main.locator("footer")).toContainText("https://");
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
  }
});
