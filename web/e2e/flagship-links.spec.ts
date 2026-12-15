import { PUBLIC_COMMERCE_PAUSED } from "../src/config/commerce-visibility";
import { expect, test } from "@playwright/test";
import { FLAGSHIP_FEATURES } from "../src/config/flagship-nav";

const destinations = new Set(
  FLAGSHIP_FEATURES.flatMap(({ href, subItems }) => [href, ...subItems.map((item) => item.href)])
    .filter((href) => href.includes("#")),
);

for (const href of destinations) {
  test(`主要ナビのページ内リンクが表示される ${href}`, async ({ page }) => {
    const response = await page.goto(href);
    expect(response?.ok()).toBe(true);
    const { hash } = new URL(href, page.url());
    await expect(page.locator(hash)).toBeVisible();
  });
}

for (const [label, href] of [
  ["講習会資料の作成を相談する", "/contact?category=training&theme=training-materials"],
  ["AI講習・研修の料金を見る", "/services/training#pricing"],
] as const) {
  test(`サイト内検索から「${label}」の目的地へ進める`, async ({ page }) => {
    await page.goto("/search");
    const search = page.getByRole("searchbox", { name: "サイト内を横断検索" });
    await search.fill(label);
    await search.press("Enter");
    const result = page.locator("[data-search-result-section]").getByRole("link", { name: new RegExp(label) });
    if (PUBLIC_COMMERCE_PAUSED) {
      await expect(page.getByRole("searchbox", { name: "サイト内を横断検索" })).toHaveValue(label);
      await expect(result).toHaveCount(0);
      return;
    }
    await expect(result).toHaveAttribute("href", href, { timeout: 15000 });
    await result.click();
    await expect(page).toHaveURL(href);
    if (href.includes("#")) {
      await expect(page.locator("#pricing")).toBeVisible();
    } else {
      await expect(page.locator("#inquiry-theme")).toHaveValue("講習・研修資料のカスタマイズ");
    }
  });
}

test("安全看板の相談は専用テーマを選択する", async ({ page }) => {
  await page.goto("/materials/safety-images");
  if (PUBLIC_COMMERCE_PAUSED) {
    await expect(page.locator("#safety-sign-custom-heading")).toHaveCount(0);
    await expect(page.locator('a[href*="category=automation"]')).toHaveCount(0);
    return;
  }
  await page.getByRole("link", { name: "安全看板のカスタマイズを相談する" }).click();
  await expect(page.locator("#inquiry-theme")).toHaveValue("安全看板のカスタマイズ");
});
