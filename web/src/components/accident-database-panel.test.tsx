import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { AccidentDatabasePanel } from "./accident-database-panel";
import type { AccidentCase } from "@/lib/types/domain";
import { EasyJapaneseProvider } from "@/contexts/easy-japanese-context";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

const mockCase: AccidentCase = {
  id: "test-001",
  title: "足場からの墜落事故",
  occurredOn: "2026-01-15",
  type: "墜落",
  workCategory: "建設業",
  severity: "重傷",
  summary: "足場の点検不足により作業員が墜落した。",
  mainCauses: ["足場の固定不良"],
  preventionPoints: ["日常点検の徹底"],
  source: { site: "職場のあんぜんサイト", url: "https://example.jp/case/test-001" },
};

const verifiedMhlwCase: AccidentCase = {
  ...mockCase,
  id: "mhlw-100620",
  provenance: "mhlw",
  source: {
    site: "職場のあんぜんサイト",
    caseId: "100620",
    url: "https://anzeninfo.mhlw.go.jp/anzen_pg/SAI_DET.aspx?joho_no=100620",
  },
};

function renderPanel(cases: AccidentCase[] = [mockCase]) {
  return render(
    <EasyJapaneseProvider>
      <AccidentDatabasePanel
        cases={cases}
        allCases={cases}
        selectedType="すべて"
        selectedCategory="すべて"
        onSelectType={() => {}}
        onSelectCategory={() => {}}
        status="success"
      />
    </EasyJapaneseProvider>
  );
}

it("初期表示・検索・条件・業種の絞り込みで公表事例を想定例より先に表示する", () => {
  const synthetic: AccidentCase = {
    ...mockCase,
    id: "synthetic-test-001",
    title: "墜落",
    provenance: "synthetic",
  };
  const preliminary: AccidentCase = {
    ...mockCase,
    id: "preliminary-test-001",
    title: "速報統計の墜落想定例",
    provenance: "preliminary",
  };
  const curated: AccidentCase = {
    ...mockCase,
    title: "製造業の墜落事例",
    occurredOn: "2025-01-15",
    workCategory: "製造業",
    provenance: "curated",
  };
  const { container } = renderPanel([synthetic, preliminary, curated, verifiedMhlwCase]);
  const resultTitles = () => screen.getAllByRole("article", { name: /^事故データ / })
    .map((card) => within(card).getByRole("heading").textContent);
  const allTitles = [verifiedMhlwCase.title, curated.title, preliminary.title, synthetic.title];
  const constructionTitles = [verifiedMhlwCase.title, preliminary.title, synthetic.title];

  expect(resultTitles()).toEqual(allTitles);
  expect(within(screen.getByRole("article", { name: "事故データ 墜落" })).getByText("教材用の想定例")).toBeTruthy();

  container.querySelector("details")!.open = true;
  fireEvent.change(screen.getByLabelText("キーワード検索"), { target: { value: "墜落" } });
  expect(resultTitles()).toEqual(allTitles);

  fireEvent.change(screen.getByLabelText("発生年"), { target: { value: "2026" } });
  expect(resultTitles()).toEqual(constructionTitles);
  fireEvent.change(screen.getByLabelText("発生年"), { target: { value: "" } });
  expect(resultTitles()).toEqual(allTitles);

  fireEvent.click(screen.getByRole("button", { name: "建設" }));
  expect(resultTitles()).toEqual(constructionTitles);
});

// 柱0: /accidents 事故データベースの主要フィルタ・ページネーション・
// カード操作は初訪の現場ペルソナが最頻繁に触る導線。
// px-3 py-1 (≈28px) 等への退行を防ぐ回帰ガード。
describe("AccidentDatabasePanel 44pxタップ標的", () => {
  it("業種フィルタチップが全て min-h-[44px]", () => {
    renderPanel();
    // 「林業」「化学」は作業カテゴリボタンにも同名で存在するため件数は10以上になる。
    const chips = screen.getAllByRole("button", { name: /^(建設|製造|医療福祉|運輸|林業|食品|小売|清掃|化学|電気)$/ });
    expect(chips.length).toBeGreaterThanOrEqual(10);
    for (const chip of chips) {
      expect(chip.className).toContain("min-h-[44px]");
    }
  });

  it("対象属性・事業所規模ボタンが全て min-h-[44px]", () => {
    renderPanel();
    for (const label of ["すべて", "女性労働者", "高齢者", "外国人", "非正規", "若年", "一般", "全規模", "大企業", "中小企業", "個人事業主"]) {
      const matches = screen.getAllByRole("button", { name: label });
      for (const btn of matches) {
        expect(btn.className).toContain("min-h-[44px]");
      }
    }
  });

  it("作業カテゴリボタンが全て min-h-[44px]", () => {
    renderPanel();
    const btn = screen.getByRole("button", { name: "建設業" });
    expect(btn.className).toContain("min-h-[44px]");
  });

  it("フィルタをリセットボタンは業種未選択時は非表示（絞り込み時のみ出現の挙動を確認）", () => {
    renderPanel();
    expect(screen.queryByText("フィルタをリセット")).toBeNull();
  });

  it("再構成事例は存在しない詳細ページへのリンクを出さない", () => {
    const { container } = renderPanel();
    expect(container.querySelector("summary")?.className).toContain("min-h-[44px]");
    expect(screen.queryByRole("link", { name: "詳細・関連事故" })).toBeNull();
    expect(screen.getByRole("link", { name: "この事例で学習する" }).className).toContain("min-h-[44px]");
    expect(screen.getByRole("link", { name: "日誌に記録" }).className).toContain("min-h-[44px]");
  });

  it("照合済み厚労省事例だけが詳細ページへ進める", () => {
    renderPanel([verifiedMhlwCase]);
    const detailLink = screen.getByRole("link", { name: "詳細・関連事故" });
    expect(detailLink.getAttribute("href")).toBe("/accidents/mhlw-100620");
    expect(detailLink.className).toContain("min-h-[44px]");
  });

  it("教材用の想定例は詳細ページへのリンクを出さない", () => {
    renderPanel([{ ...mockCase, id: "synthetic-test-001", provenance: "synthetic" }]);
    expect(screen.queryByRole("link", { name: "詳細・関連事故" })).toBeNull();
  });

  it("出典リンクが min-h-[44px]", () => {
    renderPanel();
    const sourceLink = screen.getByRole("link", { name: /出典: 職場のあんぜんサイト/ });
    expect(sourceLink.className).toContain("min-h-[44px]");
  });

  it("ページネーションの前へ/次へボタンが min-h-[44px]", () => {
    const many = Array.from({ length: 45 }, (_, i) => ({ ...mockCase, id: `test-${i}` }));
    renderPanel(many);
    expect(screen.getByRole("button", { name: "前のページへ" }).className).toContain("min-h-[44px]");
    expect(screen.getByRole("button", { name: "次のページへ" }).className).toContain("min-h-[44px]");
  });
});
