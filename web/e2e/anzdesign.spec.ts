import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { PUBLIC_COMMERCE_PAUSED } from "../src/config/commerce-visibility";

const today = {
  areaId: "kanagawa-yokohama",
  retrievedAt: "2026-12-06T08:00:00+09:00",
  forecastAt: "2026-12-06T08:00:00+09:00",
  warningScope: "横浜市",
  warning: { level: "caution", names: ["乾燥注意報"], dry: true, rainEndedAt: null, reportAt: "2026-12-06T08:00:00+09:00" },
  early: { reportAt: "2026-12-06T08:00:00+09:00", risks: [{ date: "2026-12-08", type: "風", level: "中" }] },
  quake: { event: null, retrievedAt: "2026-12-06T08:00:00+09:00" },
  days: Array.from({ length: 7 }, (_, index) => ({
    date: `2026-12-${String(index + 6).padStart(2, "0")}`, overview: index ? "晴れ" : "雨",
    high: index < 2 ? 20 : 11, low: 5, wind: 5, rain: 1, sunset: "16:28",
  })),
};

test("トップからKY、横断検索、今日の安全へ進める @smoke", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "朝礼・作業前" })).toBeVisible();
  const modes = page.getByRole("navigation", { name: "KYを作る" });
  await expect(modes.getByRole("link")).toHaveCount(3);
  await expect(page.getByRole("link", { name: /今日の安全/ }).first()).toHaveAttribute("href", "/risk");
  await expect(page.locator("[data-lp-news]").first()).toHaveAttribute("data-lp-news", "accident");
  const search = page.getByRole("search", { name: "調べる" });
  await search.getByRole("searchbox").fill("トルエン");
  await search.getByRole("button", { name: "検索" }).click();
  await expect(page).toHaveURL(/\/search\?q=/);
  await page.goto("/");
  await modes.getByRole("link", { name: "文章から" }).click();
  await expect(page.getByRole("textbox", { name: "作業の内容" })).toBeVisible();
});

test("旧KY URLとログイン不要の作業・確認・PDF・再訪", async ({ page }) => {
  await page.goto("/ky/photo");
  await expect(page).toHaveURL(/\/ky\?mode=photo$/);
  if (PUBLIC_COMMERCE_PAUSED) {
    const camera = page.getByLabel("写真を撮る", { exact: true });
    await expect(camera).toBeVisible();
    await expect(camera).toHaveAttribute("capture", "environment");
  } else {
    await expect(page.getByRole("link", { name: "写真を撮る" })).toBeVisible();
  }
  await page.goto("/ky/paper");
  await expect(page).toHaveURL(/\/ky$/);
  await page.getByRole("textbox", { name: "作業の内容" }).fill("足場の組立と外壁の塗装");
  await page.getByRole("button", { name: "危険と対策の候補を出す" }).click();
  const heading = page.getByRole("heading", { name: "危険と対策を選ぶ" });
  await expect(heading).toBeVisible();
  const pairs = page.locator(".pk-candidate[aria-pressed=true]");
  await expect(pairs).toHaveCount(3);
  const selectedPairs = await pairs.locator("strong").allTextContents();
  await page.getByRole("button", { name: "この3つでみんなに確認" }).click();
  await expect(page.getByRole("list", { name: "今日の危険と対策" }).locator("strong")).toHaveText(selectedPairs);
  await page.getByRole("textbox", { name: "参加者を追加" }).fill("現場 太郎");
  await page.getByRole("button", { name: "＋ 追加" }).click();
  await page.getByRole("textbox", { name: "職長（確認者）" }).fill("確認 花子");
  await page.getByRole("checkbox", { name: "内容を確かめました" }).check();
  await page.getByRole("button", { name: "確認できた・KY用紙にする" }).click();
  await expect(page.getByRole("heading", { name: "危険予知活動（KY）記録" })).toBeVisible();
  await expect(page.locator("[data-ky-paper] dd ol li")).toHaveCount(3);
  for (const pair of selectedPairs) await expect(page.locator("[data-ky-paper] dd ol")).toContainText(pair);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "PDF保存" }).click();
  expect((await download).suggestedFilename()).toMatch(/^KY_.*\.pdf$/);
  await page.goto("/ky");
  await expect(page.getByRole("button", { name: "前回の作業" })).toBeVisible();
  await page.getByRole("button", { name: "前回の作業" }).click();
  await expect(page.getByRole("textbox", { name: "作業の内容" })).toHaveValue("足場の組立と外壁の塗装");
});

test("写真の見本でも同じ3組を確認・KY用紙・PDFに通す", async ({ page }) => {
  await page.goto("/ky?mode=photo");
  await page.getByRole("button", { name: "見本で試す" }).click();
  await page.getByRole("button", { name: "危険と対策の候補を出す" }).click();
  const selected = page.locator(".pk-candidate[aria-pressed=true]");
  await expect(selected).toHaveCount(3);
  const before = await selected.locator("strong").allTextContents();
  await page.getByRole("button", { name: "この3つでみんなに確認" }).click();
  await expect(page.getByRole("list", { name: "今日の危険と対策" }).locator("strong")).toHaveText(before);
  await page.getByRole("button", { name: "見本 太郎", exact: true }).click();
  await page.getByRole("checkbox", { name: "内容を確かめました" }).check();
  await page.getByRole("button", { name: "確認できた・KY用紙にする" }).click();
  await expect(page.getByRole("img", { name: "KYの現場写真" })).toBeVisible();
  const record = page.locator("[data-ky-paper] dd ol");
  for (const pair of before) await expect(record).toContainText(pair);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "PDF保存" }).click();
  const path = await (await download).path();
  expect((await readFile(path)).subarray(0, 5).toString()).toBe("%PDF-");
});

test("今日の安全は地域を覚え、警報の取得不能を平常と表示しない", async ({ page }) => {
  await page.route("**/api/today-safety?*", (route) => route.fulfill({ json: today }));
  await page.goto("/risk");
  await page.getByRole("textbox", { name: "市区町村・都道府県名" }).fill("横浜市");
  await page.getByRole("button", { name: "神奈川県 横浜市", exact: true }).click();
  await expect(page.getByRole("heading", { name: "雨 20℃" })).toBeVisible();
  await expect(page.getByText("日の入り 16:28", { exact: false })).toBeVisible();
  await expect(page.getByText("警報級になる可能性", { exact: false })).toBeVisible();
  await expect(page.getByText("9℃下がる")).toBeVisible();
  await expect(page.getByRole("link", { name: /火花・火の元/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "朝礼で言う30秒" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "この条件でKYを作る" })).toHaveCount(0);
  await page.unroute("**/api/today-safety?*");
  await page.route("**/api/today-safety?*", (route) => route.fulfill({
    json: { ...today, warning: null, early: null },
  }));
  await page.goto("/risk");
  await expect(page.getByRole("region", { name: "今日の天気" })).toContainText("横浜市");
  const warning = page.getByRole("list", { name: "今日の安全の目安" }).getByRole("listitem").first();
  await expect(warning.getByRole("link", { name: "気象庁で確認" })).toBeVisible();
  await expect(warning).not.toContainText("平常");
});

test("今日の安全は現在地が取れなくても話題欄を動かさない", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator.geolocation, "getCurrentPosition", {
      value: (_success: unknown, failed: () => void) => {
        window.addEventListener("deny-location-for-test", failed, { once: true });
      },
    });
  });
  const response = await page.goto("/risk");
  expect(response?.ok()).toBe(true);
  const weather = page.getByRole("region", { name: "今日の天気" });
  await expect(weather.getByRole("status")).toHaveText("現在地を確認しています…");
  const topicHeading = page.getByRole("heading", { name: "いま知っておきたいこと" });
  const firstLink = page.getByRole("region", { name: "いま知っておきたいこと" }).locator("ul a").first();
  const initialTopic = await page.evaluate((html) => {
    const document = new DOMParser().parseFromString(html, "text/html");
    return document.querySelector('section[aria-labelledby="today-topics"] ul a')?.textContent;
  }, await response!.text());
  if (initialTopic) await expect(firstLink).toHaveText(initialTopic);
  const top = () => topicHeading.evaluate((heading) => heading.getBoundingClientRect().top);
  const initialTop = await top();
  await page.evaluate(() => window.dispatchEvent(new Event("deny-location-for-test")));
  await expect(weather.getByRole("status")).toContainText("現在地を確認できません");
  expect(await top()).toBeCloseTo(initialTop, 0);
});

test("ダーク表示のKY候補の危険度と出どころを読める", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ky");
  await page.getByRole("textbox", { name: "作業の内容" }).fill("足場の組立と外壁塗装");
  await page.getByRole("button", { name: "危険と対策の候補を出す" }).click();
  await expect(page.getByRole("heading", { name: "危険と対策を選ぶ" })).toBeVisible();
  const result = await new AxeBuilder({ page }).include("[data-ky-creator]").withRules(["color-contrast"]).analyze();
  expect(result.violations).toEqual([]);
});
