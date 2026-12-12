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
