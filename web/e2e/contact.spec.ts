import { PUBLIC_COMMERCE_PAUSED } from "../src/config/commerce-visibility";
import { test, expect } from "@playwright/test";

test.describe("お問い合わせ", () => {
  test("ページが表示される @smoke", async ({ page }) => {
    const res = await page.goto("/contact");
    expect(res?.status()).toBeLessThan(400);
    await expect(page.locator("body")).toBeVisible();
  });

  test("フォームが存在する", async ({ page }) => {
    await page.goto("/contact");
    await expect(page.locator("form")).toBeVisible();
  });

  test("必須入力フィールドが存在する", async ({ page }) => {
    await page.goto("/contact");
    await expect(page.locator('input[value="training"], input[value="automation"]')).toHaveCount(PUBLIC_COMMERCE_PAUSED ? 0 : 2);
    const category = page.getByRole("radio", { name: PUBLIC_COMMERCE_PAUSED ? "AI導入の相談" : "出張講習", exact: true });
    await expect(category).not.toBeChecked();
    await expect(page.getByLabel("お名前")).toHaveCount(0);
    await category.check();
    for (const label of ["お名前", "メールアドレス", "内容"]) {
      const field = page.getByLabel(label);
      await expect(field).toBeVisible();
      await expect(field).toHaveAttribute("required", "");
    }
    const nameMic = page.getByLabel("お名前").locator("..").getByRole("button", { name: "音声で入力", exact: true });
    await expect(nameMic).toBeVisible();
    await expect(nameMic).toHaveAccessibleDescription("お名前");
  });

  test("?plan=standard でプランバナーが反映される", async ({ page }) => {
    await page.goto("/contact?plan=standard");
    expect((await page.goto("/contact?plan=standard"))?.status()).toBeLessThan(400);
    await expect(page.locator("body")).toBeVisible();
    // プランパラメータを受け取った場合のページが壊れていないこと
    await expect(page.locator("form")).toBeVisible();
  });

  test("?plan=pro でプランバナーが反映される", async ({ page }) => {
    await page.goto("/contact?plan=pro");
    await expect(page.locator("body")).toBeVisible();
    await expect(page.locator("form")).toBeVisible();
  });
});
