import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import { render, screen, within } from "@testing-library/react";
import { assert, describe, expect, it } from "vitest";
import { PRO_MONTHLY_PRICE_YEN } from "@/lib/pro-start";
import ProTermsPage from "../pricing/terms/page";
import TermsPage from "./page";

describe("安全AIポータルの利用規約", () => {
  it("第7条のPro条件が特定商取引法に基づく表示と一致する", () => {
    const { container: details } = render(<ProTermsPage />);
    const { container: terms } = render(<TermsPage />);
    const pro = within(terms).getByRole("heading", { name: "有料プラン（Pro）" }).parentElement;
    assert(pro);
    const clauses = within(pro);

    if (PUBLIC_COMMERCE_PAUSED) {
      expect(details.innerHTML).toBe("");
      expect(pro.textContent).not.toContain("月額");
      expect(clauses.queryByRole("link")).toBeNull();
      expect(clauses.getByText(/いつでも解約できます/)).toBeDefined();
      expect(clauses.getByText(/日割りの返金/)).toBeDefined();
      return;
    }
    for (const heading of ["販売価格", "支払方法・時期", "解約", "返金"]) {
      const detail = within(details).getByText(heading, { selector: "dt" }).nextElementSibling;
      assert(detail?.textContent);
      expect(clauses.getByText(detail.textContent)).toBeDefined();
    }

    expect(clauses.getByText(new RegExp(`月額${PRO_MONTHLY_PRICE_YEN.toLocaleString("ja-JP")}円（税込）`))).toBeDefined();
    expect(clauses.getByRole("link", { name: /特定商取引法/ }).getAttribute("href")).toBe("/pricing/terms");
  });

  it("改定日と、個別の業務委託の相談・契約条件を表示する", () => {
    render(<TermsPage />);

    expect(screen.getByText("最終更新日: 2026年12月6日")).toBeDefined();
    if (PUBLIC_COMMERCE_PAUSED) {
      expect(screen.queryByText(/個別の業務委託/)).toBeNull();
      expect(screen.queryByText(/業務自動化相談/)).toBeNull();
      return;
    }
    expect(screen.getByRole("heading", { name: "個別の業務委託（業務自動化・研修・資料作成など）" })).toBeDefined();
    expect(screen.getByRole("link", { name: "業務自動化相談ページ" }).getAttribute("href")).toBe("/services/automation");
    expect(screen.getByText(/個別の見積・契約を双方で確認した後に受託/)).toBeDefined();
    expect(screen.queryByText(/オンライン決済.*提供していません/)).toBeNull();
  });
});
