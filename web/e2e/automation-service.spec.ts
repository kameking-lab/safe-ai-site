
import { expect, test } from "@playwright/test";

test.describe("出張講習と業務自動化の窓口", () => {
  test("ホームから二つのサービスに到達できる", async ({ page }) => {
    await page.goto("/");
    const footer = page.locator("[data-home-compact-footer]");
    await expect(footer.getByRole("link", { name: "安全・AIの出張講習" })).toHaveAttribute("href", "/services/training");
    await expect(footer.getByRole("link", { name: "業務自動化の外注・業務委託" })).toHaveAttribute("href", "/services/automation");
    await footer.getByRole("link", { name: "業務自動化の外注・業務委託" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "業務自動化の外注・業務委託" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "料金の目安" })).toBeVisible();
    await expect(page.locator("#overview").getByRole("link", { name: "自動化・業務委託を相談する" })).toHaveAttribute("href", "/contact?category=automation");
  });

  test("講習テーマを引き継ぎ、送信できないときも入力を保持する", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/services/training");
    await expect(page.getByRole("heading", { level: 1, name: "安全教育・生成AIの出張講習" })).toBeVisible();
    await page.locator('a[href="/contact?category=training&theme=heat-illness-training"]').click();
    await expect(page.getByRole("radio", { name: "出張講習" })).toBeChecked();
    await expect(page.getByRole("textbox", { name: /^テーマ/ })).toHaveValue("熱中症予防");
    await page.getByLabel("お名前").fill("研修 担当");
    await page.getByLabel("メールアドレス").fill("example@example.invalid");
    await page.getByRole("button", { name: "例文を入れる" }).click();
    const message = await page.getByLabel("内容", { exact: true }).inputValue();
    await page.reload();
    await expect(page.getByLabel("内容", { exact: true })).toHaveValue(message);
    await page.getByRole("button", { name: "内容を確認する" }).click();
    const review = page.getByRole("region", { name: "送信内容の確認", exact: true });
    await expect(review.getByRole("heading", { name: "送信内容の確認" })).toBeFocused();
    await review.getByRole("button", { name: "送信する" }).click();
    const alert = review.getByRole("alert");
    await expect(alert).toContainText("送信できませんでした");
    await expect(alert.getByRole("link")).toHaveAttribute(
      "href",
      `mailto:safe-ai-playwright-never-send@gmail.com?subject=${encodeURIComponent("熱中症予防")}`,
    );
    await review.getByRole("button", { name: "入力に戻る" }).click();
    await expect(page.getByLabel("内容", { exact: true })).toHaveValue(message);
  });

  test("旧アンカー・メールページ・講習リンクは単一フォームにつながる", async ({ page }) => {
    await page.goto("/services/automation#consult-form");
    await expect(page).toHaveURL(/\/contact\?category=automation$/);
    await page.goto("/contact/automation-email");
    await expect(page).toHaveURL(/\/contact\?category=automation$/);
    await page.goto("/services/automation?consultationType=wbgt-weather-notifications#consult-form");
    await expect(page).toHaveURL(/\/contact\?category=automation&theme=wbgt-weather-notifications(?:#consult-form)?$/);
    await expect(page.getByRole("textbox", { name: /^テーマ/ })).toHaveValue("WBGT・気象通知");
  });
});
