import { expect, test } from "@playwright/test";

const fatalList = "/fatal-accidents";
const filteredList = "/fatal-accidents?industry=%E5%BB%BA%E8%A8%AD%E6%A5%AD&q=%E5%A1%97%E8%A3%85";
const casePath = "/fatal-accidents/2023-D-000024";

test("資料に掲載した死亡事故のURLと事例からKYへの引継ぎ", async ({ page, request }) => {
  for (const path of [fatalList, filteredList, casePath]) {
    expect((await request.get(path, { maxRedirects: 0 })).status(), path).toBe(200);
  }
  await page.goto(fatalList);
  const first = page.locator("[data-fatal-accidents-results] > li").first();
  await expect(first).toBeVisible();
  await expect(first).not.toContainText("この収録データに発生状況の本文はありません。");
  await page.goto(casePath);
  await expect(page.getByRole("heading", { name: "災害の発生状況" })).toBeVisible();
  await expect(page.getByRole("link", { name: /AIに対策を質問/ })).toBeVisible();
  const ky = page.getByRole("link", { name: /KYを新規作成/ });
  await expect(ky).toHaveAttribute("data-ky-handoff-ready", "true");
  await ky.click();
  await expect(page).toHaveURL(/\/ky\/paper$/);
  await expect(page.locator("[data-ky-handoff-banner]")).toContainText("事例ID 2023-D-000024");
});

test("似た事例を開いて戻っても公開URLの絞り込みと一覧の位置を保つ", async ({ page }) => {
  await page.goto(filteredList);
  await expect(page.getByLabel("業種", { exact: true })).toHaveValue("建設業");
  await expect(page.getByLabel("キーワード", { exact: true })).toHaveValue("塗装");
  const list = page.locator("[data-fatal-accidents-results]");
  const count = await list.getAttribute("data-result-total");
  const similar = list.getByRole("link", { name: /似た事例/ }).last();
  await similar.scrollIntoViewIfNeeded();
  const scrollY = await page.evaluate(() => window.scrollY);
  await similar.click();
  const panel = page.getByRole("region", { name: "選択した事例と似た事例" });
  await expect(panel).toBeVisible();
  await expect(page).toHaveURL(/industry=.*&q=.*&focus=/);
  await expect(list).toHaveAttribute("data-result-total", count!);
  await page.goBack();
  await expect(page).toHaveURL(new RegExp(`${filteredList.replace("?", "\\?")}$`));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThanOrEqual(scrollY - 44);

  await similar.click();
  await panel.getByRole("link", { name: /解除/ }).click();
  await expect(panel).toHaveCount(0);
  await expect(list).toHaveAttribute("data-result-total", count!);
  await expect(page.getByLabel("キーワード", { exact: true })).toHaveValue("塗装");
});

test("入力したキーワードは似た事例でもPOSTにだけ残す", async ({ page }) => {
  await page.goto("/fatal-accidents?industry=%E5%BB%BA%E8%A8%AD%E6%A5%AD");
  await page.getByLabel("キーワード", { exact: true }).fill("塗装");
  await page.getByRole("button", { name: "検索", exact: true }).click();
  const results = page.locator("[data-fatal-accidents-results]");
  await expect(results).toHaveAttribute("data-result-total", "41");
  const relatedRequest = page.waitForRequest((request) =>
    new URL(request.url()).pathname === "/api/accident-news/search"
    && Boolean(request.postDataJSON()?.focus),
  );
  await results.getByRole("link", { name: /似た事例/ }).first().click();
  const request = await relatedRequest;
  expect(request.method()).toBe("POST");
  expect(request.postDataJSON()).toMatchObject({ industry: "建設業", q: "塗装" });
  expect(new URL(page.url()).searchParams.get("q")).toBeNull();
  await expect(results).toHaveAttribute("data-result-total", "41");
});

test("今日の安全は選んだ地域を覚え、気象が未確認でもKYを作れる", async ({ page }) => {
  await page.addInitScript(() => {
    const root = window as Window & { locationRequests?: number };
    root.locationRequests = 0;
    Object.defineProperty(navigator.geolocation, "getCurrentPosition", {
      value: (_success: unknown, reject: (error: { code: number; PERMISSION_DENIED: number }) => void) => {
        root.locationRequests = (root.locationRequests ?? 0) + 1;
        reject({ code: 1, PERMISSION_DENIED: 1 });
      },
    });
  });
  await page.route("**/api/weather-risk?*", (route) => route.fulfill({
    status: 503, json: { error: { code: "UNAVAILABLE", message: "気象を取得できません。" } },
  }));
  await page.goto("/risk");
  const region = page.getByLabel("現場の地域を検索");
  await region.fill("東京都 千代田区");
  await page.getByRole("button", { name: "この地域を表示" }).click();
  await expect(page).toHaveURL(/area=tokyo-chiyoda/);
  await page.goto("/risk");
  await expect(region).toHaveValue(/千代田区/);
  const requests = () => page.evaluate(() => Reflect.get(window, "locationRequests"));
  expect(await requests()).toBe(0);
  await page.getByRole("button", { name: "現在地で表示" }).click();
  await expect(page.getByText(/位置情報が許可されていません/)).toBeVisible();
  expect(await requests()).toBe(1);
  await page.getByLabel("今日の主な作業").selectOption("高所作業");
  const ky = page.getByRole("link", { name: "この条件でKYを作る" });
  await expect(ky).toHaveAccessibleDescription("気象・WBGTは未確認");
  await ky.click();
  await expect(page.locator("[data-ky-handoff-banner]")).toContainText("今日の現場リスク");
  await expect(page.getByText("気象・WBGTは未確認", { exact: true })).toBeVisible();
});
