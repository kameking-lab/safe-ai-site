import { expect, test } from "@playwright/test";
import { mlitResources } from "../src/data/mlit-resources";

test("資料索引から国交省・建災防の対象分野が分かる", async ({ page }) => {
  await page.goto("/resources");
  const link = page.locator('main a[href="/resources/mlit"]');
  await expect(link).toContainText("国交省・建災防");
  await expect(link).toContainText("道路");
  await link.click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("国交省・建災防 安全資料DB");
});

test("各公式ページを一度だけ掲載し、PDFを対応する掲載先にまとめる", async ({ page }) => {
  await page.goto("/resources/mlit");
  const list = page.getByRole("list", { name: "安全資料の検索結果" });
  const groups = await list.locator(":scope > li").evaluateAll((items) =>
    items.map((item) => Array.from(item.querySelectorAll("a"), (a) => ({
      url: a.href,
      label: a.textContent,
    }))),
  );
  const urls = [...new Set(mlitResources.map((r) => r.sourceUrl))];
  expect(groups.map((group) => group[0].url)).toEqual(urls);
  for (const [index, url] of urls.entries()) {
    const records = mlitResources.filter((r) => r.sourceUrl === url);
    const group = groups[index];
    expect(group.slice(1).map((link) => link.url)).toEqual(records.flatMap((r) => r.pdfUrl ?? []));
    for (const r of records) {
      expect(group.find((link) => link.url === (r.pdfUrl ?? url))?.label).toContain(r.title);
    }
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("PDFと所管を絞り込んでも掲載先が分かり、全角と半角の検索結果が一致する", async ({ page }) => {
  await page.goto("/resources/mlit");
  const query = page.getByRole("searchbox", { name: "安全資料を検索" });
  const list = page.getByRole("list", { name: "安全資料の検索結果" });
  await page.getByRole("checkbox", { name: "PDFのみ" }).check();
  await expect(list.locator('a[href$=".pdf"]')).toHaveCount(mlitResources.filter((r) => r.pdfUrl).length);
  await page.getByRole("combobox", { name: "所管" }).selectOption("道路局");
  await query.fill("ゾーン３０プラス　Ｑ＆Ａ");
  await expect(list.getByRole("link")).toHaveCount(2);
  await expect(list.getByRole("link").first()).toHaveAttribute("href", /sesaku\/anzen\.html$/);
  await expect(list.getByRole("link").last()).toHaveAttribute("href", /syokai-jirei_qa\.pdf$/);
  await query.fill("ゾーン30プラス Q&A");
  await expect(list.getByRole("link")).toHaveCount(2);
  await query.fill("該当なしの検索語");
  await expect(list).toHaveCount(0);
  await page.getByRole("button", { name: "リセット" }).click();
  await expect(page.getByRole("status")).toContainText(`${mlitResources.length}件`);
  await expect(list.getByRole("link", { name: /事故防止対策支援推進事業/ })).toBeVisible();
});

test("確認できない交通安全計画を現行資料として案内せず、旧URLを履歴に残す", async ({ page }) => {
  await page.goto("/resources/mlit");
  const main = page.getByRole("main");
  await expect(main.getByRole("link", { name: /事故防止対策支援推進事業/ })).toHaveAttribute("href", /jikoboushi2\.html$/);
  await expect(main.getByText(/令和[56]年度交通安全計画/)).toHaveCount(0);
  const oldLink = main.locator('a[href$="/jikoboushi.html"]');
  await expect(oldLink).toBeHidden();
  await main.getByText("交通安全計画のリンク確認履歴").click();
  await expect(oldLink).toBeVisible();
  await expect(oldLink).toContainText("404");
});
