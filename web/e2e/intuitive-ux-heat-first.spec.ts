import { isCommercePausedPath } from "../src/config/commerce-visibility";
import { expect, test, type Page } from "@playwright/test";

test.use({ contextOptions: { reducedMotion: "reduce" } });

const DESKTOP_NAV = [
  ["今日の安全", "/risk"],
  ["熱中症対策", "/heat-illness-prevention"],
  ["KYを作る", "/ky"],
  ["現場の掲示画面", "/signage"],
  ["現場安全看板", "/materials/safety-images"],
  ["建設計算ツール", "/tools/construction-calculators"],
  ["法律をAIに聞く", "/chatbot"],
  ["法令検索", "/law-search"],
  ["化学物質の危険を調べる", "/chemical-ra"],
  ["法改正", "/laws"],
  ["国内の死亡事故速報", "/accident-news"],
  ["死亡事故の事例", "/fatal-accidents"],
  ["事故の統計", "/accidents-analytics"],
  ["使い方", "/tutorial"],
  ["安全の解説記事", "/articles"],
  ["写真で危険予知", "/training/visual-ky"],
  ["教育・資格", "/education-certification"],
  ["自動化相談", "/services/automation"],
  ["自由に使えるスライド", "/training/safety-seminars"],
  ["安全グッズ", "/goods"],
  ["安全AIとは", "/safety-ai"],
  ["サイト内検索", "/search"],
  ["全機能一覧", "/features"],
] as const;

const MOBILE_NAV = [
  ["ホーム", "/"],
  ["化学物質", "/chemical-ra"],
  ["法律AI", "/chatbot"],
  ["教育・資格", "/education-certification"],
  ["全機能", "/features"],
] as const;

const MAIN_SERVICES = [
  ["法律をAIに聞く", "/chatbot"], ["化学物質の危険を調べる", "/chemical-ra"], ["事故の例をさがす", "/fatal-accidents"],
] as const;

async function expectMainServices(page: Page) {
  const cards = page.locator("[data-home-strength]");
  await expect(cards).toHaveCount(MAIN_SERVICES.length);
  for (const [title, href] of MAIN_SERVICES) {
    const card = cards.filter({ hasText: title });
    await expect(card).toHaveCount(1);
    await expect(card).toHaveAttribute("href", href);
  }
}

test("PCでは朝礼・検索・最新の安全情報の順で表示し、相談はフッターに置く", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { level: 1, name: "朝礼・作業前" })).toBeVisible();
  await expect(page.locator("main h1")).toHaveCount(1);
  await expectMainServices(page);
  const sections = page.locator("[data-home-lp] > section");
  expect(await sections.evaluateAll((items) => items.map((item) => item.getAttribute("aria-labelledby"))))
    .toEqual(["home-lp-title", "home-search-heading", "home-news-heading"]);
  await expect(page.locator('main [data-warning-card], main [role="alert"]')).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "主なメニュー" }).getByRole("link")).toHaveCount(5);
  await expect(page.locator('[data-lp-news="accident"]').getByRole("link", { name: "事故速報" })).toHaveAttribute("href", "/accident-news");
  await expect(page.locator('[data-lp-news="law"]').getByRole("link", { name: "注目の法改正" })).toHaveAttribute("href", "/laws");
  const footer = page.locator("[data-home-compact-footer]");
  for (const [name, href] of [
    ["安全・AIの出張講習", "/services/training"],
    ["業務自動化の外注・業務委託", "/services/automation"],
    ["Pro の条件", "/pricing/terms"],
  ]) {
    const link = footer.getByRole("link", { name, exact: true });
    if (isCommercePausedPath(href)) await expect(link).toHaveCount(0);
    else await expect(link).toHaveAttribute("href", href);
  }
  await expect(footer.getByRole("link", { name: "お問い合わせ", exact: true })).toBeVisible();
});

test("モバイルは現場の道具と最新情報を区別し、重複のないメニューをキーボードで閉じられる", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expectMainServices(page);
  await expect(page.locator("[data-lp-news]")).toHaveCount(2);
  await expect(page.getByRole("link", { name: /すべての機能を見る/ })).toHaveAttribute("href", "/features");
  const mobileNav = page.getByRole("navigation", { name: "モバイル ボトムナビゲーション" });
  await expect(mobileNav.getByRole("link")).toHaveCount(MOBILE_NAV.length);
  for (const [label, href] of MOBILE_NAV) {
    const link = mobileNav.getByRole("link", { name: label, exact: true });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute("href", href);
  }
  await expect(mobileNav.getByRole("link", { name: "熱中症", exact: true })).toHaveCount(0);
  const sections = [
    page.locator('section[aria-labelledby="home-lp-title"]'),
    page.locator('section[aria-labelledby="home-search-heading"]'),
    page.locator('section[aria-labelledby="home-news-heading"]'),
  ];
  const boxes = await Promise.all(sections.map((section) => section.boundingBox()));
  for (let index = 0; index < boxes.length - 1; index += 1) {
    expect(boxes[index]).not.toBeNull();
    expect(boxes[index + 1]).not.toBeNull();
    expect(boxes[index]!.y + boxes[index]!.height).toBeLessThanOrEqual(boxes[index + 1]!.y);
  }
  const menuButton = page.getByRole("button", { name: "メニューを開閉" });
  await menuButton.click();
  const menu = page.getByRole("region", { name: "サイトメニュー。Escキーで閉じます" });
  await expect(menu).toBeVisible();
  const menuLinkMetrics = await menu.getByRole("link").evaluateAll((links) =>
    links.map((link) => ({ href: link.getAttribute("href"), height: link.getBoundingClientRect().height })),
  );
  expect(menuLinkMetrics.every(({ height }) => height >= 44)).toBe(true);
  const mobilePrimaryHrefs = await mobileNav.getByRole("link").evaluateAll((links) =>
    links.map((link) => link.getAttribute("href")),
  );
  expect(menuLinkMetrics.map(({ href }) => href).filter((href) => mobilePrimaryHrefs.includes(href))).toEqual([]);
  const menuHrefs = menuLinkMetrics.map(({ href }) => href);
  const articles = await page.request.get("/sitemap-articles.xml");
  expect(articles.ok()).toBe(true);
  const hasArticles = (await articles.text()).includes("<loc>");
  // Header search has its own mobile entrypoint.
  const expectedMenuHrefs = [
    ...DESKTOP_NAV.map(([, href]) => href).filter((href) =>
      !isCommercePausedPath(href) && !mobilePrimaryHrefs.includes(href) && href !== "/search" && (href !== "/articles" || hasArticles),
    ),
    "/notifications",
    "/account",
  ];
  expect(menuHrefs).toEqual(expectedMenuHrefs);
  expect(new Set(menuHrefs).size).toBe(menuHrefs.length);
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(menuButton).toBeFocused();
});

test("JavaScript無効でも現場の道具・事故の確認状態・通常リンクをSSR HTMLに保持する", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false, reducedMotion: "reduce", viewport: { width: 390, height: 844 }, locale: "ja-JP" });
  try {
    const page = await context.newPage();
    const response = await page.goto("/", { waitUntil: "domcontentloaded" });
    expect(response?.status()).toBe(200);
    const noScriptNavigation = page.getByRole("navigation", { name: "JavaScriptなしで利用できる機能" });
    await expect(noScriptNavigation).toBeVisible();
    expect(await noScriptNavigation.getByRole("link").evaluateAll((links) =>
      links.map((link) => link.getAttribute("href")),
    )).toEqual(["/chatbot", "/chemical-ra", "/accident-news", "/laws"]);
    await expectMainServices(page);
    const accidentCard = page.locator('[data-lp-news="accident"]');
    const report = accidentCard.locator("h3 a");
    if (await report.count()) {
      await expect(report).toBeVisible();
      await expect(accidentCard).toContainText("原因未確認");
      await expect(accidentCard.locator("time").first()).toHaveAttribute("datetime", /\d{4}-\d{2}-\d{2}/);
    } else {
      // Playwrightの既定のテキスト照合はnoscriptを除外するため、画面に表示された文を検査する。
      await expect(accidentCard).toBeVisible();
      await expect(accidentCard).toContainText("取得できません", { useInnerText: true });
      await expect(accidentCard).toContainText("事故の有無は判断できません", { useInnerText: true });
      await expect(accidentCard.getByRole("link", { name: "事故速報" })).toHaveAttribute("href", "/accident-news");
    }
    await expect(page.getByText(/産業医が辞任・解任・退任したとき/).first()).toBeVisible();
    const tools = page.locator("[data-home-lp]");
    const mainEntrances = tools.getByRole("navigation", { name: "主な機能" });
    expect(await mainEntrances.getByRole("link").evaluateAll((links) =>
      links.map((link) => link.getAttribute("href")),
    )).toEqual(["/chatbot", "/chemical-ra", "/fatal-accidents"]);
    await expect(mainEntrances.getByRole("link", { name: "化学物質の危険を調べる" })).toHaveAttribute("href", "/chemical-ra");
    await expect(tools.getByRole("navigation", { name: "KYを作る" })
      .getByRole("link", { name: "文章から", exact: true })).toHaveAttribute("href", "/ky?mode=text");
    await expect(page.getByRole("link", { name: /すべての機能を見る/ })).toHaveAttribute("href", "/features");
    const details = page.locator("details[data-mobile-site-menu]");
    await details.locator(":scope > summary").focus();
    await page.keyboard.press("Enter");
    await expect(details).toHaveAttribute("open", "");
    await expect(details.getByRole("link", { name: "通知", exact: true })).toBeVisible();
  } finally {
    await context.close();
  }
});

test("主要作業ページは入力・現在値を先に示し、通常時の警告壁と操作乱立を出さない", async ({ page }) => {
  const routes = [
    ["/heat-illness-prevention", "#heat-area"],
    ["/ky", "#ky-work-description"],
    ["/chemical-ra", "#chemical-onebox-input"],
    ["/law-search", '[aria-label="法令フリーワード検索"]'],
    ["/accidents", '[aria-label="事故事例キーワード検索"]'],
  ] as const;
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [route, targetSelector] of routes) {
    await page.goto(route, { waitUntil: "domcontentloaded" });
    await expect(page.locator("main h1"), route).toHaveCount(1);
    await expect(page.locator(targetSelector).first(), route).toBeVisible();
    await expect(page.locator("main [role=alert]"), route).toHaveCount(0);
    const nextActions = page.locator('main section[aria-labelledby="contextual-next-actions"] a[href]');
    expect(await nextActions.count(), route).toBeLessThanOrEqual(3);
  }
});

test("旗艦ツールは1つのH1と主入力・主操作を初期画面内に示し、400%相当幅でも操作できる", async ({ page }) => {
  const routes = [
    ["/risk", '#today-area'],
    ["/ky", "#ky-work-description"],
    ["/chemical-ra", "#chemical-onebox-input"],
    ["/chatbot", '[aria-label="質問入力"]'],
    ["/law-search", '[aria-label="法令フリーワード検索"]'],
    ["/accidents", '[aria-label="事故事例キーワード検索"]'],
    ["/education-certification/finder", "#cert-work button"],
  ] as const;
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [route, targetSelector] of routes) {
    await page.goto(route, { waitUntil: "domcontentloaded" });
    await expect(page.locator("main h1")).toHaveCount(1);
    const primary = page.locator(targetSelector).first();
    await expect(primary, route).toBeVisible();
    if (route === "/risk") await expect(primary).toHaveAccessibleName("市区町村・都道府県名");
    await primary.focus();
    await expect(primary, route).toBeFocused();
    const box = await primary.boundingBox();
    expect(box, route).not.toBeNull();
    expect(box?.y ?? 844, route).toBeGreaterThanOrEqual(0);
    expect((box?.y ?? 844) + (box?.height ?? 0), route).toBeLessThanOrEqual(844);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
  }
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/chatbot", { waitUntil: "domcontentloaded" });
  await expect(page.getByLabel("質問入力")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
});
