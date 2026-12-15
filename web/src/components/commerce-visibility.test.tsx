import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import { Footer } from "./footer";
import { WorkSupportSection } from "./work-support-section";
import { SafetySignCustomization } from "./safety-image-library/safety-sign-customization";
import AutomationExamplesPage from "@/app/(main)/automation-examples/page";
import sitemap from "@/app/sitemap";

it("共通フッター・運営者・安全看板・サンプル集の受託案内をまとめて切り替える", () => {
  const html = renderToStaticMarkup(<><Footer /><WorkSupportSection /><SafetySignCustomization /><AutomationExamplesPage /></>);
  for (const marker of [
    "有料の受託サービス", "coconala.com", "n838317f8153d", "対応業務・お見積り",
    "自動化サンプル", "出張講習", "Pro の条件", "category=automation", "/services/automation",
  ]) {
    expect(html.includes(marker), marker).toBe(!PUBLIC_COMMERCE_PAUSED);
  }
  expect(html).toContain("nbe0fafcf0f34");
  expect(html).toContain('href="/contact"');
});

it("サイトマップには公開中の案内だけを掲載する", () => {
  const paths = new Set(sitemap().map(({ url }) => new URL(url).pathname));
  for (const path of ["/services/training", "/services/automation", "/automation-examples", "/bcp", "/insurance"]) {
    expect(paths.has(path), path).toBe(!PUBLIC_COMMERCE_PAUSED);
  }
  expect(paths.has("/dpa")).toBe(false);
  expect(paths.has("/security")).toBe(true);
  expect(paths.has("/training/safety-seminars")).toBe(true);
});
