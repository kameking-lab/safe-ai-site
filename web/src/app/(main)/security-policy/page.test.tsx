import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PUBLIC_BRAND, PUBLIC_OPERATOR } from "@/lib/public-operator";
import SecurityPolicyPage, { metadata } from "./page";
import OperatorPage, { metadata as operatorMetadata } from "../about/operator/page";
import { LEGAL_OPERATOR } from "@/lib/legal-operator";

describe("情報セキュリティ基本方針", () => {
  it("IPAのサンプルと同じ5項目を並べる", () => {
    render(<SecurityPolicyPage />);
    const headings = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(headings).toEqual([
      "1. 経営者の責任",
      "2. 社内体制の整備",
      "3. 従業員の取組",
      "4. 法令及び契約上の要求事項の遵守",
      "5. 違反及び事故への対応",
    ]);
  });

  it("制定日とブランド・肩書を表示する", () => {
    const { container } = render(<SecurityPolicyPage />);
    const text = container.textContent ?? "";
    expect(text).toContain("制定日 2026年12月6日");
    expect(text).toContain(PUBLIC_BRAND);
    expect(text).toContain(PUBLIC_OPERATOR);
    expect(text).not.toContain(LEGAL_OPERATOR.company);
    expect(text).not.toContain(LEGAL_OPERATOR.representative);
    expect(text).not.toMatch(/\d{2,4}-\d{2,4}-\d{3,4}/);
    expect(text).not.toMatch(/[都道府県].{0,6}[区市町村]|丁目|番地/);
    expect(text).not.toMatch(/ISO|ISMS|SOC|Pマーク|プライバシーマーク|認証を取得|SECURITY ACTION/);
    expect(metadata.alternates?.canonical).toBe("/security-policy");
  });
});

describe("運営者情報", () => {
  it("検索対象外のページの折りたたみ内に運営会社と代表者を表示する", () => {
    const { container } = render(<OperatorPage />);
    const details = container.querySelector("details");
    expect(operatorMetadata.robots).toEqual({ index: false, follow: true });
    expect(details?.open).toBe(false);
    expect(details?.textContent).toContain(LEGAL_OPERATOR.company);
    expect(details?.textContent).toContain(LEGAL_OPERATOR.representative);
    expect(document.querySelector('script[type="application/ld+json"]')).toBeNull();
  });
});
