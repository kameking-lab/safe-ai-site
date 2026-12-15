
import { COMMERCE_PATHS, PUBLIC_COMMERCE_PAUSED } from "../src/config/commerce-visibility";
import { expect, test } from "@playwright/test";

test.describe("出張講習と業務自動化の窓口", () => {
  test("ホームから二つのサービスに到達できる", async ({ page }) => {
    await page.goto("/");
    if (PUBLIC_COMMERCE_PAUSED) {
      await expect(page.locator('a[href^="/services/"], a[href^="/pricing"], a[href^="/automation-examples"]')).toHaveCount(0);
      return;
    }
    const footer = page.locator("[data-home-compact-footer]");
    await expect(footer.getByRole("link", { name: "安全・AIの出張講習" })).toHaveAttribute("href", "/services/training");
    await expect(footer.getByRole("link", { name: "業務自動化の外注・業務委託" })).toHaveAttribute("href", "/services/automation");
    await footer.getByRole("link", { name: "業務自動化の外注・業務委託" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "業務自動化の外注・業務委託" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "料金の目安" })).toBeVisible();
    await expect(page.locator("#overview").getByRole("link", { name: "自動化・業務委託を相談する" })).toHaveAttribute("href", "/contact?category=automation");
  });

  test("講習テーマを引き継ぎ、送信できないときも入力を保持する", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/services/training");
    if (PUBLIC_COMMERCE_PAUSED) {
      await expect(page).toHaveURL("/");
      await page.goto("/contact?category=training&theme=heat-illness-training");
      await expect(page.getByRole("radio")).toHaveCount(2);
      await expect(page.locator('input[name="category"]:checked')).toHaveCount(0);
      await expect(page.locator("#inquiry-theme")).toHaveCount(0);
      return;
    }
    await expect(page.getByRole("heading", { level: 1, name: "安全教育・生成AIの出張講習" })).toBeVisible();
    await page.locator('a[href="/contact?category=training&theme=heat-illness-training"]').click();
    await expect(page.getByRole("radio", { name: "出張講習" })).toBeChecked();
    await expect(page.getByRole("textbox", { name: /^テーマ/ })).toHaveValue("熱中症予防");
    await page.getByLabel("お名前").fill("研修 担当");
    await page.getByLabel("メールアドレス").fill("example@example.invalid");
    await page.getByRole("button", { name: "例文を入れる" }).click();
    const message = await page.getByLabel("内容", { exact: true }).inputValue();
    await page.reload();
    await expect(page.getByLabel("内容", { exact: true })).toHaveValue(message);
    await page.getByRole("button", { name: "内容を確認する" }).click();
    const review = page.getByRole("region", { name: "送信内容の確認", exact: true });
    await expect(review.getByRole("heading", { name: "送信内容の確認" })).toBeFocused();
    await review.getByRole("button", { name: "送信する" }).click();
    const alert = review.getByRole("alert");
    await expect(alert).toContainText("送信できませんでした");
    await expect(alert.getByRole("link")).toHaveAttribute(
      "href",
      `mailto:safe-ai-playwright-never-send@gmail.com?subject=${encodeURIComponent("熱中症予防")}`,
    );
    await review.getByRole("button", { name: "入力に戻る" }).click();
    await expect(page.getByLabel("内容", { exact: true })).toHaveValue(message);
  });

  test("旧アンカー・メールページ・講習リンクは単一フォームにつながる", async ({ page }) => {
    if (PUBLIC_COMMERCE_PAUSED) {
      for (const path of [...COMMERCE_PATHS, "/pricing/start", "/pricing/terms", "/pricing/success"]) {
        const response = await page.request.get(path, { maxRedirects: 0 });
        expect(response.status(), path).toBe(307);
        expect(new URL(response.headers().location, response.url()).href).toBe(new URL("/", response.url()).href);
        // 末尾 / 付きは Next の正規化（308）を経てトップへ着く。
        const followed = await page.request.get(path + "/?returnTo=private");
        expect(new URL(followed.url()).pathname, path + "/").toBe("/");
      }
      return;
    }
    await page.goto("/services/automation#consult-form");
    await expect(page).toHaveURL(/\/contact\?category=automation$/);
    await page.goto("/contact/automation-email");
    await expect(page).toHaveURL(/\/contact\?category=automation$/);
    await page.goto("/services/automation?consultationType=wbgt-weather-notifications#consult-form");
    await expect(page).toHaveURL(/\/contact\?category=automation&theme=wbgt-weather-notifications(?:#consult-form)?$/);
    await expect(page.getByRole("textbox", { name: /^テーマ/ })).toHaveValue("WBGT・気象通知");
  });
});

test("公開ページのHTMLには停止中の販売・相談先を含めず、無料リンクを残す", async ({ request }) => {
  test.setTimeout(120_000);
  // Next.js はリクエストのクエリも埋め込むので、旧分類についてはリンク先を検査する。
  const blocked = /\/pricing|\/services\/(?:training|automation)|\/automation-examples|\/contact\/automation-email|href=[^>]*?category=(?:training|automation)|coconala\.com|n838317f8153d|nbd15c4e43c98|n8fa962d280cd|n45654cd0b84d|n1f60da5385ea|自動化相談|出張講習|Pro の条件|月額980円|有料の受託サービス|初回30分相談無料|導入相談を申し込む|導入相談も案内|システムの導入相談|掲示画面の導入を相談|業務自動化について相談|有料記事|Proで続ける/;
  for (const path of [
    "/security", "/organization", "/lms", "/features/comparison",
    "/", "/about", "/about/operator", "/about/quality", "/about/usage-notes",
    "/features", "/site-map", "/search", "/safety-ai", "/contact", "/contact?category=automation", "/contact?category=training",
    "/signage", "/guides/safety-signage", "/privacy", "/terms", "/for/consultant", "/for/solo", "/chatbot", "/ky", "/safety-diary",
    "/training/visual-ky", "/training/safety-seminars", "/training/safety-seminars/fall-prevention",
    "/training/ai-seminars", "/training/ai-seminars/ai-chat-work", "/education-certification",
    "/heat-illness-prevention", "/heat-illness-prevention/slides", "/heat-illness-prevention/elearning",
    "/materials/safety-images", "/subsidies", "/subsidies/calculator", "/tools/construction-calculators",
    "/e-learning/safety/first-class-health-officer", "/e-learning/safety/occupational-safety-consultant",
    "/e-learning/safety/occupational-health-consultant",
  ]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    const html = await response.text();
    if (PUBLIC_COMMERCE_PAUSED) expect(html.match(blocked)?.[0], path).toBeUndefined();
    if (PUBLIC_COMMERCE_PAUSED) {
      expect(html, path).not.toMatch(/独立後|法人化|予算感|希望時期|AI導入の相談|デモの相談|法人プラン|有料プラン|note\.com\/anzen_ai_jp\/?(?:["?#]|$)/);
      if (path === "/terms") expect(html).not.toMatch(/返金|解約|有料プラン/);
    }
    if (path === "/organization" || path === "/lms") expect(html).not.toContain("2026年秋");
    if (path === "/about") {
      expect(html.includes("coconala.com")).toBe(!PUBLIC_COMMERCE_PAUSED);
      expect(html).toContain("nbe0fafcf0f34");
    }
    if (path === "/education-certification") {
      expect(html.includes("nbd15c4e43c98")).toBe(!PUBLIC_COMMERCE_PAUSED);
      expect(html).toContain("n995c64038dd7");
    }
  }
});

test("機能紹介と構造化データの料金表示は同じ設定に従う", async ({ request }) => {
  for (const path of ["/", "/chatbot", "/ky", "/features", "/about", "/chemical-ra", "/site-records/procedure", "/guides/ky-sheet", "/training/visual-ky", "/subsidies"]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    const html = await response.text();
    if (PUBLIC_COMMERCE_PAUSED) {
      expect(html, path).not.toMatch(/無料|有料|安全AI Pro|Proで使えます|料金プラン|アップグレード|月額|円\/月|自動化料金|priceCurrency|isAccessibleForFree/);
    } else if (path === "/chemical-ra" || path === "/site-records/procedure") {
      expect(html, path).toContain("無料");
      expect(html, path).toContain("priceCurrency");
    }
  }
});
