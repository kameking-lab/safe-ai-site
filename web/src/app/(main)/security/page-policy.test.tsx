import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import PrivacyPage from "../privacy/page";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import SecurityPage from "./page";

describe("security page implementation alignment", () => {
  it("AI学習・ログ削除・DB事業者を実装以上に断定しない", () => {
    const { container } = render(<SecurityPage />);
    const text = container.textContent ?? "";
    expect(text).toContain("一律に保証しません");
    expect(text).not.toContain("永続ログへ保存しません");
    expect(text.includes("独立後")).toBe(!PUBLIC_COMMERCE_PAUSED);
    expect(text.includes("法人化後")).toBe(!PUBLIC_COMMERCE_PAUSED);
    expect(text.includes("SAML SSO")).toBe(!PUBLIC_COMMERCE_PAUSED);
    expect(text).toContain("最大24時間キャッシュ");
    expect(text).toContain("Supabase");
    expect(text).not.toContain("30日で自動削除");
    expect(text).not.toContain("モデルの学習には利用されません");
    expect(text).not.toContain("Vercel Postgres（Neon）Singapore");
  });

  it("両ページに送信条件と実際の保存・削除の範囲を表示する", () => {
    for (const page of [<PrivacyPage key="privacy" />, <SecurityPage key="security" />]) {
      const { container } = render(page);
      for (const phrase of ["質問と直近の会話", "化学物質のリスク判定には生成AIを使いません", "一律に保証しません", "データベースに保存", "30日経過後の保守処理", "最大24時間キャッシュ", "事例ごとに保存"]) {
        expect(container.textContent).toContain(phrase);
      }
    }
  });

  it("ウェブの販売停止中もアプリ購入と問い合わせの説明を残す", () => {
    const { container } = render(<PrivacyPage />);
    const text = container.textContent ?? "";
    for (const phrase of ["Stripe", "Pro", "見積り", "業務自動化", "予算感", "希望時期"]) {
      expect(text.includes(phrase)).toBe(!PUBLIC_COMMERCE_PAUSED);
    }
    for (const phrase of ["お問い合わせ", "App Store", "RevenueCat", "90日", "作成から3年", "ログイン"]) {
      expect(text).toContain(phrase);
    }
  });

  it("認証は公開確認時点で未提供と明示し、JSON-LDを重複しない", () => {
    const { container } = render(<SecurityPage />);
    expect(screen.getByText(/公開確認では認証エンドポイントが利用できませんでした/)).toBeTruthy();
    expect(container.querySelectorAll('script[type="application/ld+json"]')).toHaveLength(1);
  });
});
