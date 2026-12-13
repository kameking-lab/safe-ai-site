import { expect, test } from "@playwright/test";

const guide = "/guides/chemical-ra-create-simple";

for (const { href, label, destination, heading } of [
  {
    href: "/education/hoteikyoiku/chemical-ra",
    label: "安全衛生教育の案内",
    destination: "/education",
    heading: "安全衛生教育",
  },
  {
    href: "/guides/annual-safety-plan-generator",
    label: "ガイド一覧",
    destination: "/guides",
    heading: "安全衛生ツールの使い方",
  },
  {
    href: "/goods",
    label: "保護具の選び方",
    destination: "/goods",
    heading: "保護具の選び方",
  },
]) {
  test(`化学物質ガイドから「${label}」の案内どおりに移動できる`, async ({ page }) => {
    await page.goto(guide);
    const card = page.locator(`main section a[href="${href}"]`);
    await expect(card).toContainText(label);
    await card.click();
    await expect(page).toHaveURL(destination);
    await expect(page.getByRole("heading", { level: 1, name: heading, exact: true })).toBeVisible();
  });
}

test("化学物質ガイドのFAQと出典を画面と構造化データで照合する", async ({ page }) => {
  await page.goto(guide);
  const main = page.getByRole("main");
  await expect(main).toContainText("再計算");
  await expect(main).toContainText("年次計画の自動作成は利用できません");
  await expect(main).not.toContainText("講習対応教育プログラム");
  const schemas = (await page.locator('script[type="application/ld+json"]').allTextContents())
    .flatMap((raw) => JSON.parse(raw));
  const faq = schemas.find((item) => item["@type"] === "FAQPage");
  const article = schemas.find((item) => item["@type"] === "Article");
  const answers = await main.locator("article p").allTextContents();
  expect(answers.length).toBeGreaterThan(0);
  expect(faq.mainEntity.map((item: { acceptedAnswer: { text: string } }) => item.acceptedAnswer.text)).toEqual(answers);
  const sources = await main.locator('section a[href^="https://"]').evaluateAll(
    (links) => links.map((link) => link.getAttribute("href")),
  );
  expect(sources).toContain("https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/0000099121_00005.html");
  expect(sources.some((url) => url?.includes("/kagakubussitu/index.html"))).toBe(false);
  expect(article.citation.map((item: { url: string }) => item.url)).toEqual(sources);
});

const chatbotGuide = "/guides/anzeneho-ai-chatbot";

for (const { href, heading, purpose } of [
  { href: "/laws", heading: "法改正", purpose: "施行日" },
  { href: "/law-search", heading: "法令・条文を検索", purpose: "条番号" },
  { href: "/circulars", heading: "厚労省通達・告示・指針 一覧", purpose: "文書番号" },
]) {
  test(`安衛法AIガイドで「${heading}」の用途を選んで開ける`, async ({ page }) => {
    await page.goto(chatbotGuide);
    const card = page.locator(`main section a[href="${href}"]`);
    await expect(card.locator("p").first()).toHaveText(heading);
    await expect(card).toContainText(purpose);
    await card.click();
    await expect(page).toHaveURL(href);
    await expect(page.getByRole("heading", { level: 1, name: heading, exact: true })).toBeVisible();
    if (href === "/law-search") {
      await expect(page.getByRole("searchbox", { name: "条番号で検索" })).toBeVisible();
      await expect(page.getByRole("searchbox", { name: "法令フリーワード検索" })).toBeVisible();
    }
  });
}

test("安衛法AIの確認手順と構造化データに同じ使い分けを示す", async ({ page }) => {
  await page.goto(chatbotGuide);
  const steps = await page.locator("main section ol li p:nth-of-type(2)").allTextContents();
  const schemas = (await page.locator('script[type="application/ld+json"]').allTextContents())
    .flatMap((raw) => JSON.parse(raw));
  const howTo = schemas.find((item) => item["@type"] === "HowTo");
  expect(steps.join("")).toContain("「公式原文」");
  expect(steps.join("")).toMatch(/法令・条文を検索.*法改正.*通達/);
  expect(howTo.step.map((step: { text: string }) => step.text)).toEqual(steps);
  const chatLink = page.locator('main section ol li').filter({ has: page.locator('a[href="/chatbot"]') });
  await expect(chatLink).toHaveCount(1);
  await expect(chatLink).toContainText("質問を日本語で入力");
  expect(howTo.step.filter((step: { url?: string }) => step.url === "https://www.anzen-ai-portal.jp/chatbot"))
    .toEqual([expect.objectContaining({ name: "質問を日本語で入力" })]);
  await expect(page.getByRole("main")).not.toContainText(/条文一覧|全文検索（条文・通達）/);
});
