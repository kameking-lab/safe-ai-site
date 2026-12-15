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
    if (PUBLIC_COMMERCE_PAUSED) {
      expect(details.innerHTML).toBe("");
      expect(terms.textContent).not.toMatch(/有料プラン|Pro|月額|解約|返金/);
      expect(terms.querySelector('a[href="/pricing/terms"]')).toBeNull();
      return;
    }
    const pro = within(terms).getByRole("heading", { name: "有料プラン（Pro）" }).parentElement;
    assert(pro);
    const clauses = within(pro);

    for (const heading of ["販売価格", "支払方法・時期", "解約", "返金"]) {
      const detail = within(details).getByText(heading, { selector: "dt" }).nextElementSibling;
      assert(detail?.textContent);
      expect(clauses.getByText(detail.textContent)).toBeDefined();
    }

    expect(clauses.getByText(new RegExp(`月額${PRO_MONTHLY_PRICE_YEN.toLocaleString("ja-JP")}円（税込）`))).toBeDefined();
    expect(clauses.getByRole("link", { name: /特定商取引法/ }).getAttribute("href")).toBe("/pricing/terms");
  });

  it("条番号が連続し、社内利用と再販売の扱いを区別する", () => {
    const { container } = render(<TermsPage />);
    const headings = within(container).getAllByRole("heading", { level: 2 });
    expect(headings).toHaveLength(PUBLIC_COMMERCE_PAUSED ? 9 : 10);
    headings.forEach((heading, index) => expect(heading.textContent).toMatch(new RegExp("^第" + (index + 1) + "条（")));
    expect(container.textContent).toContain("自社やご自身の現場の安全衛生活動に利用できます");
    expect(container.textContent).toContain("無断で転載すること、再販売・有償で再配布すること");
    expect(container.textContent).not.toContain("商業利用");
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
