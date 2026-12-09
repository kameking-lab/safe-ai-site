import { test, expect } from "@playwright/test";

const pages = [
  { path: "/", label: "トップページ" },
  { path: "/accidents", label: "事故事例検索（補助）" },
  { path: "/law-search", label: "法改正検索" },
  { path: "/chemical-ra", label: "化学物質RA" },
  { path: "/education", label: "教育" },
  { path: "/chatbot", label: "チャットボット" },
  { path: "/pricing", label: "料金プラン" },
  { path: "/about", label: "概要" },
  { path: "/contact", label: "お問い合わせ" },
];

for (const { path, label } of pages) {
  test(`${label} (${path}) が表示される @smoke`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBeLessThan(400);
    await expect(page.locator("body")).toBeVisible();
  });
}

test("サイト概要は肩書きで監修を示し、氏名はnoindexの運営者情報を開くと表示する @smoke", async ({ page }) => {
  await page.goto("/about");
  const header = page.locator("main header");
  await expect(header.getByRole("link", { name: "運営・開発・監修：労働安全コンサルタント（安全AIポータル運営）", exact: true }))
    .toHaveAttribute("href", "/about/project-story");
  await header.getByRole("link", { name: "運営者情報", exact: true }).click();
  await expect(page).toHaveURL(/\/about\/operator$/u);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /\bnoindex\b/u);
  const details = page.getByRole("main").locator("details");
  const representative = details.locator("dd").filter({ hasText: /^代表取締役\s+\S/u });
  await expect(representative).toHaveCount(1);
  await expect(representative).toBeHidden();
  await details.getByText("運営者情報を開く", { exact: true }).click();
  await expect(representative).toBeVisible();
  const representativeName = (await representative.innerText()).replace(/^代表取締役\s+/u, "");

  await page.goBack();
  await expect(page).toHaveURL(/\/about$/u);
  await expect(page.locator("body")).not.toContainText(representativeName);
});

test("法令検索は初期フォームと第61条の正本確認導線をSSRで表示する @smoke", async ({
  page,
}) => {
  const response = await page.goto(
    "/law-search?law=%E5%8A%B4%E5%83%8D%E5%AE%89%E5%85%A8%E8%A1%9B%E7%94%9F%E6%B3%95&art=%E7%AC%AC61%E6%9D%A1",
  );

  expect(response?.status()).toBe(200);
  await expect(
    page.getByRole("searchbox", { name: "法令フリーワード検索" }),
  ).toBeVisible();
  await expect(
    page.getByRole("searchbox", { name: "条番号で検索" }),
  ).toHaveValue("第61条");
  await expect(page.getByText("第61条", { exact: true }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "e-Gov" }).first()).toBeVisible();
});

test("横断検索は一次資料の検証・法的位置付け・一致と実在する出典を明示する @smoke", async ({
  page,
}) => {
  await page.goto("/search?q=%E5%AE%89%E8%A1%9B%E6%B3%95%20%E7%AC%AC61%E6%9D%A1");

  const firstResult = page.locator("main li").filter({ hasText: "第61条" }).first();
  await expect(firstResult).toBeVisible({ timeout: 20_000 });
  await expect(firstResult).toContainText("種別: 資格");
  await expect(firstResult).toContainText("検証状態: 一次資料・内容確認待ち");
  await expect(firstResult.locator(".portal-status").first()).toHaveText("省令");
  await expect(firstResult).toContainText("一致: 要約");
  await expect(firstResult).not.toContainText("更新日・対象時点: 未登録");

  const search = page.getByRole("searchbox", { name: "サイト内を横断検索" });
  await search.fill("CAS");
  await search.press("Enter");
  const sourcedResult = page.locator('[data-search-result-section="search-other-results"] li').filter({ hasText: "CAS 79-74-3" }).first();
  await expect(sourcedResult).toBeVisible();
  await expect(sourcedResult).toContainText("出典: 厚生労働省 化学物質情報");
  await expect(sourcedResult).toContainText("検証状態:");
});
