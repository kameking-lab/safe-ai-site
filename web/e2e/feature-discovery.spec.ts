import { expect, test } from "@playwright/test";

const shortcuts = [
  ["朝礼クイックアクセス", "/quick", "ツール"],
  ["安全研修", "/training/safety-seminars", "教育"],
  ["AI実務研修", "/training/ai-seminars", "教育"],
  ["建設計算ツール", "/tools/construction-calculators", "ツール"],
  ["現場安全看板", "/materials/safety-images", "ツール"],
] as const;

test("トップから全機能を開き、研修・実務ツールを名前と区分で探せる", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "すべての機能を見る" }).click();
  const list = page.getByRole("region", { name: "機能一覧" });
  const input = page.getByRole("searchbox", { name: "機能名・目的で絞り込む" });
  const group = page.getByRole("group", { name: "機能区分" });
  const all = group.getByRole("button", { name: "すべて" });
  await expect(all).toHaveCSS("text-decoration-line", "underline");
  await group.getByRole("button", { name: "実務ツール" }).click();
  await expect(all).toHaveCSS("text-decoration-line", "none");
  await expect(group.getByRole("button", { name: "実務ツール" })).toHaveCSS("text-decoration-line", "underline");
  for (const [name, href] of shortcuts) {
    await input.fill(name);
    await expect(list.getByRole("status")).toHaveText("1件を表示");
    await expect(list.getByRole("link")).toHaveCount(1);
    await expect(list.getByRole("link", { name, exact: true })).toHaveAttribute("href", href);
  }
  await input.fill("ＡＩ　研修");
  await expect(list.getByRole("link", { name: "AI実務研修" })).toBeVisible();
  await group.getByRole("button", { name: "自動化の例" }).click();
  await expect(list.getByRole("link")).toHaveCount(0);
  await list.getByRole("button", { name: "絞り込みを解除" }).click();
  await expect(input).toBeFocused();
  await expect(list.getByRole("status")).toHaveText(`${await list.getByRole("link").count()}件を表示`);
});

for (const [name, href, category] of [
  ...shortcuts,
  ["法令検索", "/law-search", "法令"],
  ["化学物質検索", "/chemical-database", "化学物質"],
  ["死亡事故データベース", "/fatal-accidents", "事故"],
] as const) {
  test(`トップで「${name}」を検索し「${category}」に絞っても目的の機能が残る`, async ({ page }) => {
    await page.goto("/");
    const search = page.getByRole("search", { name: "調べる" });
    await search.getByRole("searchbox").fill(name);
    await search.getByRole("button", { name: "検索" }).click();
    const destinations = page.locator('[data-search-result-section="search-destinations"]');
    const result = destinations.locator(`a[href="${href}"]`);
    await expect(result).toContainText(`種別: ${category}`);
    await page.getByRole("tab", { name: new RegExp(`^${category}`) }).click();
    await expect(result).toBeVisible();
    await result.click();
    await expect(page).toHaveURL(href);
  });
}
