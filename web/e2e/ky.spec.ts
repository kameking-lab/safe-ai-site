import { expect, test } from "@playwright/test";

test("以前のKY用紙・写真のURLから同じ入口を開く @smoke", async ({ page }) => {
  await page.goto("/ky/paper");
  await expect(page).toHaveURL(/\/ky$/);
  await expect(page.getByRole("heading", { level: 1, name: "KYを作る" })).toBeVisible();
  await page.goto("/ky/photo");
  await expect(page).toHaveURL(/\/ky\?mode=photo$/);
  await expect(page.getByRole("textbox", { name: "作業の内容" })).toBeVisible();
});

test("KYの正規URLに4ステップのHowToを出す", async ({ page }) => {
  await page.goto("/ky");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/ky$/);
  const structured = await page.locator('script[type="application/ld+json"]').allTextContents();
  const howTo = structured.map((script) => JSON.parse(script)).flat().find((entry) => entry["@type"] === "HowTo");
  expect(howTo?.step?.map(({ name }: { name: string }) => name)).toEqual(["入れる", "選ぶ", "確認", "完成"]);
});

test("新しいKYは最初に入力を表示し、既存の端末下書きも開ける", async ({ page }) => {
  await page.goto("/ky");
  await expect(page.getByRole("textbox", { name: "作業の内容" })).toBeVisible();
  await expect(page.getByRole("button", { name: "危険と対策の候補を出す" })).toBeDisabled();
  await page.getByRole("button", { name: "記録", exact: true }).click();
  await page.getByRole("link", { name: "これまでのKY用紙・下書き" }).click();
  await expect(page).toHaveURL(/\/ky\/drafts$/);
  await expect(page.getByRole("heading", { level: 1, name: "KYを作る" })).toBeVisible();
});
