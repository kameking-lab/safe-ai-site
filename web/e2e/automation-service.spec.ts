import { expect, test, type Page } from "@playwright/test";

const SERVICE_PATH = "/services/automation";

async function fillCompactForm(page: Page) {
  await expect(
    page.locator('form[data-automation-consult-ready="true"]'),
  ).toBeVisible();
  await page.getByLabel("返信先メール（必須）", { exact: true }).fill("tester@example.invalid");
  await page.getByLabel("困っている作業（必須）", { exact: true }).fill(
    "毎週5つのCSVを手作業で結合し、重複確認と集計に3時間かかっています。",
  );
  await page.getByRole("checkbox", { name: /個人情報の取扱い.*同意/ }).check();
}

test.describe("業務自動化・講習・資料作成サービス", () => {
  test("ホーム、ナビ、サービス案内から目的が分かる導線で到達できる", async ({
    page,
  }) => {
    await page.goto("/");
    const newHome = page.locator("[data-home-lp]");
    const legacyHome = page.locator("#home-relaunch-title");
    let homeCta;
    let consultationMode = "unavailable";
    if (await newHome.count()) {
      await expect(newHome).toHaveCount(1);
      await expect(legacyHome).toHaveCount(0);
      const mode = await newHome.locator("[data-consult-mode]").getAttribute("data-consult-mode");
      homeCta = newHome.locator("#consult").getByRole("link", {
        name: mode === "unavailable" ? "料金・受付状況を見る" : "自動化について相談する",
        exact: true,
      });
      consultationMode = mode ?? "unknown";
      if (mode === "mail_client") {
        await expect(homeCta).toHaveAttribute("href", "/contact/automation-email");
        await expect(newHome.locator("#consult")).toContainText("メールアプリを使います");
      } else if (mode === "web_form") {
        await expect(homeCta).toHaveAttribute("href", "/services/automation#consult-form");
      } else {
        expect(mode).toBe("unavailable");
        await expect(homeCta).toHaveAttribute("href", "/services/automation");
        await expect(newHome.locator("#consult")).toContainText("受付停止中");
      }
    } else {
      await expect(legacyHome).toHaveCount(1);
      homeCta = page.locator('#home-automation [data-automation-cta-position="home_primary"]');
      const label = (await homeCta.innerText()).trim();
      expect(["無料相談を始める", "メールで相談する", "料金と例を見る"]).toContain(label);
      consultationMode = label === "メールで相談する" ? "mail_client"
        : label === "無料相談を始める" ? "web_form" : "unavailable";
      await expect(homeCta).toHaveAttribute("href", label === "メールで相談する"
        ? "/contact/automation-email" : "/services/automation#consult-form");
      if (label === "料金と例を見る") {
        await expect(page.locator("#home-automation")).toContainText("相談受付を停止");
      }
    }
    await expect(homeCta).toBeVisible();
    const destination = await homeCta.getAttribute("href");
    await homeCta.click();
    if (destination === "/contact/automation-email") {
      await expect(page).toHaveURL(/\/contact\/automation-email$/);
      await expect(page.getByRole("heading", {
        level: 1, name: "メールアプリで相談文を作成", exact: true,
      })).toBeVisible();
      await expect(page.getByText("送信前の注意", { exact: true })).toBeVisible();
    } else {
      await expect(page).toHaveURL(new RegExp(`${SERVICE_PATH}(?:#.*)?$`));
      await expect(page.getByRole("heading", {
        level: 1, name: /業務自動化・講習を\s*小さな一件から。/,
      })).toBeVisible();
    }

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await expect(
      page.locator('[data-automation-cta-position="global_nav"]'),
    ).toHaveAttribute("href", "/services/automation");

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.getByRole("button", { name: "メニューを開閉" }).click();
    await expect(
      page.locator('[data-automation-cta-position="mobile_nav"]'),
    ).toHaveAttribute("href", "/services/automation");

    await page.goto("/safety-ai");
    const safetyLabel = consultationMode === "mail_client" ? "メールで相談する"
      : consultationMode === "web_form" ? "自社向けに相談する" : "自動化例・料金を見る";
    const safetyHref = consultationMode === "mail_client" ? "/contact/automation-email"
      : consultationMode === "web_form" ? "/services/automation#consult-form" : "/services/automation";
    const safetyCta = page.locator("#customize").getByRole("link", {
      name: safetyLabel, exact: true,
    });
    await expect(safetyCta).toBeVisible();
    await expect(safetyCta).toHaveAttribute("href", safetyHref);
  });

  test("料金・事例・補助金候補を6セクションで示す", async ({ page }) => {
    const response = await page.goto(SERVICE_PATH, { waitUntil: "domcontentloaded" });
    expect(response?.status()).toBe(200);
    const sections = [
      "overview",
      "pricing",
      "model-cases",
      "services",
      "funding",
      "consult-form",
    ];
    expect(sections).toHaveLength(6);
    await expect(
      page.locator("[data-automation-service] > section[id]"),
    ).toHaveCount(6);
    for (const id of sections) {
      await expect(page.locator(`#${id}`), id).toHaveCount(1);
    }
    const pricingCards = page.locator("#pricing [data-primary-pricing] > article");
    await expect(pricingCards).toHaveCount(3);
    await expect(pricingCards).toHaveText([
      /ちょこっと自動化[\s\S]*33,000〜88,000円[\s\S]*目安1〜2週間[\s\S]*軽微修正1回/,
      /業務フロー自動化[\s\S]*110,000〜440,000円[\s\S]*目安3〜8週間[\s\S]*修正2回/,
      /講習・資料作成[\s\S]*55,000円から[\s\S]*2〜6週間/,
    ]);
    await expect(page.getByText("33,000〜88,000円").first()).toBeVisible();
    const pricingDetails = page.locator("#pricing details").first();
    await expect(pricingDetails).not.toHaveAttribute("open", "");
    await pricingDetails.locator("summary").click();
    await expect(page.getByText(/大幅な仕様変更、現地作業/)).toBeVisible();
    await expect(page.locator("#model-cases article")).toHaveCount(3);
    await expect(page.locator("#faq")).toHaveCount(0);
    await expect(page.locator("#overview [role=alert]")).toHaveCount(0);
  });

  test("固有metadata、self canonical、Open Graph、構造化データを持つ", async ({ page }) => {
    await page.goto(SERVICE_PATH, { waitUntil: "domcontentloaded" });
    await expect(page).toHaveTitle(/業務自動化・AI活用・講習・資料作成の相談/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      /Excel.*定型業務.*初回30分無料.*33,000円/,
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      "https://www.anzen-ai-portal.jp/services/automation",
    );
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      "content",
      /業務自動化・AI活用/,
    );
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      "content",
      "summary_large_image",
    );

    const schemas = await page.locator('script[type="application/ld+json"]').allTextContents();
    for (const schema of schemas) expect(() => JSON.parse(schema)).not.toThrow();
    const serializedSchemas = schemas.join("\n");
    expect(serializedSchemas).toContain('"@type":"Service"');
    expect(serializedSchemas).toContain('"@type":"BreadcrumbList"');
    expect(serializedSchemas).not.toContain("aggregateRating");
  });

  test("320〜1440pxで本文が横にはみ出さず、主要CTAは44px以上", async ({ page }) => {
    for (const width of [320, 360, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: width < 768 ? 844 : 900 });
      await page.goto(SERVICE_PATH, { waitUntil: "domcontentloaded" });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        ),
        `${width}px horizontal overflow`,
      ).toBeLessThanOrEqual(2);

      const cta = page.locator("[data-primary-action]");
      await expect(cta).toBeVisible();
      const box = await cta.boundingBox();
      expect(box?.height ?? 0, `${width}px CTA height`).toBeGreaterThanOrEqual(44);
      expect(box?.width ?? 0, `${width}px CTA width`).toBeGreaterThanOrEqual(44);
    }
  });

  test("200%文字拡大とreduced motionでも主要内容とフォームへ到達できる", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(SERVICE_PATH);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "料金", exact: true })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
    ).toBeLessThanOrEqual(2);
    await page.locator("#consult-form").scrollIntoViewIfNeeded();
    await expect(page.getByLabel("返信先メール（必須）", { exact: true })).toBeVisible();
    await expect(page.getByLabel("困っている作業（必須）", { exact: true })).toBeVisible();
  });

  test("JavaScript無効でも料金・想定例・対象業務と相談代替を確認できる", async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
    const page = await context.newPage();
    const response = await page.goto(SERVICE_PATH, { waitUntil: "domcontentloaded" });
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText("初回30分は無料", { exact: true }).first()).toBeVisible();
    await expect(page.getByText(/33,000円/).first()).toBeVisible();
    await page.locator("#pricing details").first().locator("summary").click();
    await expect(page.getByText(/大幅な仕様変更、現地作業/)).toBeVisible();
    await expect(page.locator("#model-cases article")).toHaveCount(3);
    await expect(page.getByRole("heading", { name: "依頼できること" })).toBeVisible();
    await expect(page.getByText(/Webフォームを利用できません/)).toBeVisible();
    await expect(page.locator("#faq")).toHaveCount(0);
    await context.close();
  });

  test("キーボードで2必須項目の相談を送信し、受理時に入力や受付番号をURLへ出さない", async ({
    page,
  }) => {
    await page.route("**/api/automation-consult", async (route) => {
      const headers = route.request().headers();
      expect(headers["idempotency-key"]).toMatch(/^[A-Za-z0-9._:-]{16,100}$/);
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ok: true,
          referenceId: "AC-20260723-ABCDEF012345",
          receivedAt: "2026-07-23T10:00:00+09:00",
        }),
      });
    });
    await page.goto(`${SERVICE_PATH}#consult-form`);

    await expect(page.locator('form[data-automation-consult-ready="true"]')).toBeVisible();
    const email = page.getByLabel("返信先メール（必須）", { exact: true });
    const problem = page.getByLabel("困っている作業（必須）", { exact: true });
    await email.focus();
    await page.keyboard.type("tester@example.invalid");
    await page.keyboard.press("Tab");
    await expect(problem).toBeFocused();
    await page.keyboard.type("毎週5つのCSVを手作業で結合し、重複確認と集計に3時間かかっています。");
    await page.getByRole("checkbox", { name: /個人情報の取扱い.*同意/ }).focus();
    await page.keyboard.press("Space");
    await expect(page.getByRole("checkbox", { name: /個人情報の取扱い.*同意/ })).toBeChecked();
    await page.getByRole("button", { name: "相談を送信する", exact: true }).focus();
    await page.keyboard.press("Enter");

    const success = page
      .getByRole("status")
      .filter({ hasText: "運営者への送信が受理されました" });
    await expect(success).toBeFocused();
    await expect(success).toContainText("運営者への送信が受理されました");
    await expect(page).toHaveURL(`${SERVICE_PATH}#consult-form`);
    await expect(success).toContainText("AC-20260723-ABCDEF012345");
    await expect(success).toContainText("受信箱への到着は、この画面では確認できません");
    await expect(success).toContainText("受付メールの自動返信はありません");
    await expect(success).not.toContainText("受付メールを送信しました");
    expect(page.url()).not.toContain("AC-20260723-ABCDEF012345");
    expect(page.url()).not.toContain("tester@example.invalid");
  });

  test("エラー要約から項目へ移動でき、スクリーンリーダー名がある", async ({ page }) => {
    await page.goto(`${SERVICE_PATH}#consult-form`);
    await expect(
      page.locator('form[data-automation-consult-ready="true"]'),
    ).toBeVisible();
    await page.getByRole("button", { name: "相談を送信する", exact: true }).click();
    const summary = page.getByRole("alert", { name: "入力内容を確認してください" });
    await expect(summary).toBeFocused();
    const errorLink = summary.getByRole("link", {
      name: /返信用メールアドレス：/,
    });
    await expect(errorLink).toHaveAttribute("href", "#automation-consult-email");
    await errorLink.click();
    await expect(page.getByLabel("返信先メール（必須）", { exact: true })).toBeFocused();
    await expect(page.getByLabel("返信先メール（必須）", { exact: true })).toHaveAttribute("aria-invalid", "true");
  });

  test("送信連打はAPIを1回だけ呼び、送信中ボタンを無効化する", async ({ page }) => {
    let requestCount = 0;
    await page.route("**/api/automation-consult", async (route) => {
      requestCount += 1;
      await new Promise((resolve) => setTimeout(resolve, 500));
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true, referenceId: "AC-20260723-ABCDEF012345" }),
      });
    });
    await page.goto(`${SERVICE_PATH}#consult-form`);
    await fillCompactForm(page);
    const submit = page.getByRole("button", { name: "相談を送信する", exact: true });
    await submit.evaluate((button: HTMLButtonElement) => {
      button.click();
      button.click();
    });
    await expect(page.getByRole("button", { name: "送信中です" })).toBeDisabled();
    await expect(page.getByRole("status")).toBeVisible();
    expect(requestCount).toBe(1);
  });

  test("メール通知失敗を成功と偽装せず、安全な一般表現を出す", async ({ page }) => {
    await page.route("**/api/automation-consult", (route) =>
      route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({
          ok: false,
          error: {
            code: "delivery_failed",
            message: "provider secret and internal details",
          },
        }),
      }),
    );
    await page.goto(`${SERVICE_PATH}#consult-form`);
    await fillCompactForm(page);
    await page.getByRole("button", { name: "相談を送信する", exact: true }).click();
    const alert = page.getByRole("alert").filter({ hasText: "一部の通知が届いている可能性" });
    await expect(alert).toContainText("一部の通知が届いている可能性");
    await expect(alert).toContainText("同じ内容・同じ識別子で再試行");
    await expect(page.getByLabel("返信先メール（必須）", { exact: true })).toBeDisabled();
    await expect(alert).not.toContainText("provider secret");
    await expect(page.getByText("運営者への送信が受理されました")).toHaveCount(0);
  });
  test("arbitrary reference stays hidden and unresolved with the same retry", async ({ page }) => {
    const requests: Array<{ key: string | undefined; body: string | null }> = [];
    await page.route("**/api/automation-consult", async route => {
      requests.push({ key: route.request().headers()["idempotency-key"], body: route.request().postData() });
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, referenceId: "AUTO-DO-NOT-EXPOSE" }) });
    });
    await page.goto(`${SERVICE_PATH}#consult-form`);
    await fillCompactForm(page);
    await page.getByRole("button", { name: "相談を送信する", exact: true }).click();
    await expect(page.getByRole("alert").filter({ hasText: "受付状況を確認できません" })).toBeVisible();
    await expect(page.getByText("AUTO-DO-NOT-EXPOSE")).toHaveCount(0);
    await expect(page.getByText("運営者への送信が受理されました")).toHaveCount(0);
    await expect(page.getByLabel("返信先メール（必須）", { exact: true })).toBeDisabled();
    await page.getByRole("button", { name: "同じ送信を確認する" }).click();
    await expect.poll(() => requests.length).toBe(2);
    expect(requests[1]).toEqual(requests[0]);
    expect(page.url()).not.toContain("AUTO-DO-NOT-EXPOSE");
    expect(page.url()).not.toContain("tester@example.invalid");
  });

});
