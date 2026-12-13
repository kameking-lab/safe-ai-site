import { expect, test } from "@playwright/test";

test("通達一覧の該当なしから公式検索と条件の解除に進める", async ({ page }) => {
  await page.goto("/circulars");
  const main = page.getByRole("main");
  const results = main.locator('a[href^="/circulars/"]');
  await expect(results.first()).toBeVisible();
  await main.getByRole("searchbox", { name: "通達・告示・指針のキーワード検索" }).fill("no-matching-notice");
  await expect(results).toHaveCount(0);
  await expect(main.getByRole("status", { name: /該当なし/ })).toContainText("条件をクリア");
  await expect(main.getByText(/キーワード・期間・種別を緩めて/)).toHaveCount(0);
  const official = main.locator('a[href="https://www.mhlw.go.jp/hourei/"]');
  await expect(official).toHaveCount(1);
  await expect(official).not.toHaveAttribute("aria-current", "page");
  await expect(main).toContainText("通知検索");
  await main.getByRole("button", { name: "条件をクリア" }).click();
  await expect(results.first()).toBeVisible();
});

test("通達一覧から資料索引を開き、同じ掲載先を重複せずに案内する", async ({ page }) => {
  await page.goto("/circulars");
  await page.locator('main a[href="/resources"]').click();
  await expect(page).toHaveURL("/resources");
  const panel = page.getByRole("tabpanel");
  const link = panel.locator('a[href="https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/0000116133.html"]');
  await expect(link).toHaveCount(1);
  await expect(link).toHaveText("厚生労働省の掲載ページ");
  await expect(panel.getByText("現行", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("main")).not.toContainText("二次索引候補");
});

test("厚労省の掲載ページとPDFの文書番号で一覧と資料索引を検索できる", async ({ page }) => {
  for (const path of ["/circulars", "/resources"]) {
    await page.goto(path);
    const main = page.getByRole("main");
    const input = main.getByRole("searchbox", { name: /キーワード検索/ });
    const title = main.getByText("労働安全衛生規則の一部を改正する省令の施行等について", { exact: true });
    await expect(title).toBeVisible();
    await input.fill("no-matching-notice");
    await expect(title).toHaveCount(0);
    await input.fill("基発0520第６号");
    await expect(title).toBeVisible();
    await input.fill("基 発 0 5 2 0 第 6 号");
    await expect(title).toBeVisible();
  }
});

test("通達の発出日とテーマを組み合わせて一覧と資料索引から原文をたどれる", async ({ page }) => {
  const pdf = "https://www.mhlw.go.jp/content/11303000/001490911.pdf";
  for (const path of ["/resources", "/circulars"]) {
    await page.goto(path);
    const main = page.getByRole("main");
    const input = main.getByRole("searchbox", { name: /キーワード検索/ });
    await input.fill("令和７年５月２０日　熱中症");
    const row = main.getByRole("listitem").filter({ hasText: "基発0520第6号" });
    await expect(row).toContainText("熱中症");
    await input.fill("基発0520第６号 熱中症 該当しない語");
    await expect(row).toHaveCount(0);
    await input.fill("熱中症 基 発 0 5 2 0 第 6 号");
    await expect(row).toHaveCount(1);
    if (path === "/circulars") {
      const link = row.locator('a[href^="/circulars/"]');
      const title = await link.innerText();
      await link.click();
      await expect(main.getByRole("heading", { level: 1 })).toHaveText(title);
      await expect(main.locator("header")).toContainText("熱中症");
      await expect(main.locator("header")).toContainText("令和7年5月20日");
    }
    await expect(main.locator('a[href="' + pdf + '"]')).toHaveCount(1);
  }
});
