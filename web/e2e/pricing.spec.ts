
import { PUBLIC_COMMERCE_PAUSED } from "../src/config/commerce-visibility";
import { test, expect } from "@playwright/test";

test.describe("旧料金ページの統合", () => {
  test("旧料金URLは現行の業務自動化サービスへ恒久転送する @smoke", async ({ request }) => {
    const response = await request.get("/pricing", { maxRedirects: 0 });
    if (PUBLIC_COMMERCE_PAUSED) {
      expect(response.status()).toBe(307);
      expect(new URL(response.headers().location, response.url()).pathname).toBe("/");
      return;
    }
    expect(response.status()).toBe(308);
    expect(response.headers().location).toBe("/services/automation");
  });

  test("転送後に対応業務、お見積り、相談の入口を確認できる", async ({ page }) => {
    await page.goto("/pricing");
    if (PUBLIC_COMMERCE_PAUSED) {
      await expect(page).toHaveURL("/");
      await expect(page.locator('a[href^="/pricing"]')).toHaveCount(0);
      return;
    }
    await expect(page).toHaveURL(/\/services\/automation$/);
    await expect(page.getByRole("heading", { level: 1, name: "業務自動化の外注・業務委託" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "料金の目安" })).toBeVisible();
    await expect(page.locator("#overview").getByRole("link", { name: "自動化・業務委託を相談する" })).toHaveAttribute("href", "/contact?category=automation");
  });
});
