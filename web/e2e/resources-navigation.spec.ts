import { expect, test } from "@playwright/test";
import { mhlwLeaflets } from "../src/data/mhlw-leaflets";

test.beforeEach(async ({ page }) => {
  await page.goto("/resources");
  await page.getByRole("tab", { name: /リーフレット/ }).click();
  await expect(page.getByRole("heading", { name: "リーフレット一覧" })).toBeAttached();
});

test("条件を指定せずに全資料を掲載順に一度ずつたどれる", async ({ page }) => {
  const panel = page.getByRole("tabpanel");
  const bottom = panel.getByRole("navigation", { name: "一覧下のページ移動" });
  const next = bottom.getByRole("button", { name: "次へ" });
  const previous = bottom.getByRole("button", { name: "前へ" });
  await expect(previous).toBeDisabled();
  let visited = 0;
  while (visited < mhlwLeaflets.length) {
    const rows = await panel.getByRole("listitem").evaluateAll((items) =>
      items.map((item) => ({
        title: item.querySelector("h3")?.textContent,
        urls: Array.from(item.querySelectorAll("a"), (a) => a.getAttribute("href")),
      })),
    );
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      const item = mhlwLeaflets[visited];
      expect(row.title).toBe(item.title);
      expect(row.urls).toContain(item.pdfUrl ?? item.detailUrl);
      visited++;
    }
    await expect(panel.getByRole("status")).toContainText(
      `${visited - rows.length + 1}〜${visited}件`,
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (visited === mhlwLeaflets.length) break;
    await next.click();
    await expect(panel.getByRole("status")).toBeFocused();
    await expect(panel.getByRole("status")).toBeInViewport();
  }
  await expect(next).toBeDisabled();
  await previous.click();
  await expect(next).toBeEnabled();
});

test("最終ページから検索・条件クリア・タブ切替で先頭ページに戻る", async ({ page }) => {
  const panel = page.getByRole("tabpanel");
  const top = panel.getByRole("navigation", { name: "一覧上のページ移動" });
  const pages = top.getByRole("combobox");
  const first = panel.getByRole("listitem").first();
  await pages.selectOption({ index: (await pages.locator("option").count()) - 1 });
  await expect(panel.getByRole("listitem").last()).toContainText(mhlwLeaflets.at(-1)!.title);
  const input = panel.getByRole("searchbox");
  await input.fill("医療従事者向け");
  await expect(panel.getByRole("listitem")).toHaveCount(
    mhlwLeaflets.filter((item) => item.target === "medical").length,
  );
  await expect(first).toContainText("医療従事者向け");
  await input.fill("no-matching-leaflet");
  await expect(panel.getByRole("listitem")).toHaveCount(0);
  await expect(top).toHaveCount(0);
  await panel.getByRole("button", { name: "条件クリア" }).click();
  await expect(first).toContainText(mhlwLeaflets[0].title);
  await top.getByRole("button", { name: "次へ" }).click();
  await page.getByRole("tab", { name: /通達/ }).click();
  await page.getByRole("tab", { name: /リーフレット/ }).click();
  await expect(first).toContainText(mhlwLeaflets[0].title);
});

test("ファイル形式と掲載先を区別し、共通の出典をまとめる", async ({ page }) => {
  const panel = page.getByRole("tabpanel");
  const query = panel.getByRole("searchbox");
  await query.fill("講義用スライド");
  const slides = panel.locator('a[href$=".pptx"]');
  await expect(slides).toHaveText(
    mhlwLeaflets.filter((item) => item.detailUrl?.endsWith(".pptx")).map(() => /PPTX/),
  );
  await expect(panel.locator(`a[href="${mhlwLeaflets[0].sourceUrl}"]`)).toHaveCount(1);
  await query.fill("労働災害を防止しよう");
  const external = panel.locator('a[href^="https://www.jniosh.johas.go.jp/"]');
  await expect(external).toHaveText(
    mhlwLeaflets.filter((item) => item.pdfUrl?.startsWith("https://www.jniosh.johas.go.jp/"))
      .map(() => "PDFを開く（外部サイト）"),
  );
});

test("開けなかったPDFでは確認履歴と厚労省の一覧を案内する", async ({ page }) => {
  const panel = page.getByRole("tabpanel");
  await panel.getByRole("searchbox").fill("事故由来廃棄物等処分業務に従事する労働者");
  const row = panel.getByRole("listitem").filter({ hasText: "ガイドライン" });
  await expect(row.getByRole("link", { name: "厚労省の一覧で探す" })).toHaveAttribute("href", mhlwLeaflets[0].sourceUrl);
  await expect(row.getByRole("link", { name: /PDFを開く/ })).toHaveCount(0);
  await row.locator("summary").click();
  await expect(row.getByRole("link", { name: /404/ })).toHaveAttribute("href", /000567690\.pdf$/);
  await panel.getByRole("searchbox").fill("【PDF形式】");
  await expect(panel).toContainText("資料名も確認できていません。");
});
