import { expect, test } from "@playwright/test";

const loader = 'script[src*="adsbygoogle.js"]';
const scripts = `script#adsense-bootstrap, ${loader}`;

test.beforeEach(async ({ page, baseURL }) => {
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin === baseURL) return route.continue();
    if (url.hostname === "pagead2.googlesyndication.com" && url.pathname === "/pagead/js/adsbygoogle.js") {
      // 読み込み時点の値を記録し、後から同意設定が反映されても区別できるようにする。
      return route.fulfill({
        contentType: "application/javascript",
        body: `document.currentScript.dataset.initialPrivacy = JSON.stringify([
          window.adsbygoogle?.requestNonPersonalizedAds, window.adsbygoogle?.pauseAdRequests
        ])`,
      });
    }
    return route.abort("blockedbyclient");
  });
});

test("AdSense の初期化と読み込みは初期 head・hydration 後ともにこの順で1回ずつ", async ({ page }) => {
  await page.setExtraHTTPHeaders({ DNT: "1" });
  const response = await page.goto("/laws#token=test");
  const initial = await page.evaluate(({ html, scripts }) => {
    const doc = new DOMParser().parseFromString(html, "text/html");
    return Array.from(doc.head.querySelectorAll(scripts), (script) => script.id);
  }, { html: await response!.text(), scripts });
  expect(initial).toEqual(["adsense-bootstrap", "adsense-init"]);

  // 同意設定の同期は hydration 後の useEffect で行われる。
  await expect(page.locator("[data-cookie-settings-trigger]")).toBeVisible();
  await expect(page.locator(loader)).toHaveCount(1);
  expect(await page.locator("head").locator(scripts).evaluateAll((nodes) => nodes.map((n) => n.id))).toEqual(initial);
  await expect(page.locator(loader)).toHaveAttribute("data-initial-privacy", "[1,1]");
});

test("クエリ付きの対象外ページには広告コードを出さない", async ({ page }) => {
  await page.goto("/laws?query=test");
  await expect(page.locator("[data-cookie-settings-trigger]")).toBeVisible();
  await expect(page.locator(scripts)).toHaveCount(0);
});

test("hydration のやり直しでも初期 head の広告タグを再作成しない", async ({ page, baseURL }) => {
  // 広告とは無関係な body の差異で React にルートを再描画させる。
  await page.route(`${baseURL}/laws`, async (route) => {
    const response = await route.fetch();
    const html = await response.text();
    const body = html.replace(/<noscript>[\s\S]*?<\/noscript>/g, "");
    expect(body).not.toBe(html);
    await route.fulfill({ response, body });
  });
  await page.goto("/laws");
  await expect(page.locator("[data-cookie-settings-trigger]")).toBeVisible();
  await expect(page.locator(loader)).toHaveCount(1);
  await expect(page.locator("head #adsense-bootstrap")).toHaveCount(1);
});

test("広告の取得失敗を hydration 前から記録する", async ({ page }) => {
  await page.route("https://pagead2.googlesyndication.com/**", (route) => route.abort("blockedbyclient"));
  await page.goto("/laws");
  await expect(page.locator("[data-cookie-settings-trigger]")).toBeVisible();
  await expect(page.locator(loader)).toHaveAttribute("data-load-failed", "1");
});
