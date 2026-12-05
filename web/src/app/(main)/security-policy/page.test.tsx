import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PUBLIC_COMPANY, PUBLIC_REPRESENTATIVE } from "@/lib/public-operator";
import SecurityPolicyPage, { metadata } from "./page";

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

  it("制定日と会社名・代表者で署名し、電話番号・住所・認証取得を書かない", () => {
    const { container } = render(<SecurityPolicyPage />);
    const text = container.textContent ?? "";
    expect(text).toContain("制定日 2026年12月6日");
    expect(text).toContain(PUBLIC_COMPANY);
    expect(text).toContain(PUBLIC_REPRESENTATIVE);
    expect(text).not.toMatch(/\d{2,4}-\d{2,4}-\d{3,4}/);
    expect(text).not.toMatch(/[都道府県].{0,6}[区市町村]|丁目|番地/);
    expect(text).not.toMatch(/ISO|ISMS|SOC|Pマーク|プライバシーマーク|認証を取得|SECURITY ACTION/);
    expect(metadata.alternates?.canonical).toBe("/security-policy");
  });
});
