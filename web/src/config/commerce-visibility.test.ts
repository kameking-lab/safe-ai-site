import { describe, expect, it } from "vitest";
import { isQuarantinedPublicPath } from "@/lib/public-content-policy";
import { COMMERCE_PATHS, PUBLIC_COMMERCE_PAUSED, isCommercePausedPath, isPaidExternalLink } from "./commerce-visibility";

describe("公開中の販売・受託案内", () => {
  it.each([...COMMERCE_PATHS, "/pricing/start", "/pricing/terms", "/pricing/success"])("%s のクエリや末尾スラッシュも判定する", (path) => {
    for (const suffix of ["", "/", "?returnTo=/ky", "/?type=test#details"]) {
      expect(isCommercePausedPath(path + suffix)).toBe(PUBLIC_COMMERCE_PAUSED);
      // 旧 /pricing 自体は公開再開後も従来の隔離条件がある。
      if (path !== "/pricing") {
        expect(isQuarantinedPublicPath(path + suffix)).toBe(PUBLIC_COMMERCE_PAUSED);
      }
    }
  });

  it.each(["/account", "/api/stripe/webhook", "/api/mobile/v1/billing/config", "/pricing-guide", "/contact", "/training/safety-seminars", "/services/training-tools"])("%s は対象外", (href) => {
    expect(isCommercePausedPath(href)).toBe(false);
  });

  it("有料記事・プロフィールと出品先を識別する", () => {
    for (const suffix of ["", "/", "?utm_source=portal", "/#about"]) {
      expect(isPaidExternalLink("https://note.com/anzen_ai_jp" + suffix)).toBe(true);
    }
    for (const key of ["n838317f8153d", "nbd15c4e43c98", "n8fa962d280cd", "n45654cd0b84d", "n1f60da5385ea"]) {
      expect(isPaidExternalLink(`https://note.com/anzen_ai_jp/n/${key}/?utm_source=portal`)).toBe(true);
    }
    expect(isPaidExternalLink("https://coconala.com/services/4349455")).toBe(true);
    expect(isPaidExternalLink("https://coconala.com.example.org/")).toBe(false);
    expect(isPaidExternalLink("https://note.com/anzen_ai_jp/n/nbe0fafcf0f34")).toBe(false);
    expect(isPaidExternalLink("/contact")).toBe(false);
  });
});
