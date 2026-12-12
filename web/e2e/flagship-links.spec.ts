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
