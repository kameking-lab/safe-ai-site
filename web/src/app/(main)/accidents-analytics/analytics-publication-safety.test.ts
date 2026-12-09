import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const readSource = (path: string) =>
  readFileSync(resolve(process.cwd(), path), "utf8");

describe("事故分析ダッシュボードの公開表示", () => {
  it("グラフに発生率の注意を残し、分母・期間・欠損値・出典をページ下部の開閉欄にまとめる", () => {
    const source = readSource("src/app/(main)/accidents-analytics/AnalyticsDashboardImpl.tsx");
    expect(source.match(/発生率ではありません/g)).toHaveLength(1);
    expect(source.match(/数え方と出典/g)).toHaveLength(1);
    const sourceIndex = source.indexOf("数え方と出典");
    expect(sourceIndex).toBeGreaterThan(source.indexOf("<RiskVisualSummary"));
    const details = source.slice(sourceIndex);
    expect(details).toContain("事故型条件だけを除いた件数");
    expect(details).toContain("yearRangeLabel(yearOptions)");
    expect(details).toContain("欠損値を除いて集計");
    expect(details).toContain("厚生労働省・死亡災害データベース");
    expect(details).toContain("事例検索は別のデータベース");
  });

  it("事故分析への残存導線を現行の名称と12種類表記に統一する", () => {
    const sources = [
      "src/components/accidents-meta-info.tsx",
      "src/components/accidents-reports/industry-report-view.tsx",
      "src/app/(main)/accidents-reports/page.tsx",
      "src/data/seo/keyword-landing.ts",
    ].map(readSource);
    const combined = sources.join("\n");

    expect(combined).not.toContain("事故統計ダッシュボード");
    expect(combined).not.toMatch(/25\s*(?:軸|種類)/u);
    expect(combined).toContain("事故分析ダッシュボード");
    expect(combined).toContain("12種類");
  });

  it("母集団の総件数と現在の絞り込み件数を別の値で表示する", () => {
    const source = readSource(
      "src/app/(main)/accidents-analytics/AnalyticsDashboardImpl.tsx",
    );

    expect(source).toContain(
      "formatNumber(aggregates.meta.datasetCases)",
    );
    expect(source.match(/formatNumber\(aggregates.meta.filteredCases\)/g)).toHaveLength(1);
    expect(source).toContain(
      "SOURCE_LABELS[aggregates.meta.filters.source]",
    );
    expect(source).not.toContain(
      "<strong>既定の母集団</strong>は厚労省死亡災害個票",
    );
    expect(source).not.toContain(
      "数値は\n              <Link href=\"/accidents\"",
    );
  });

  it("速報と収録事例を分離し、図をフィルタ直後に置いて履歴復元を可能にする", () => {
    const page = readSource("src/app/(main)/accidents-analytics/analytics-page-view.tsx");
    const dashboard = readSource(
      "src/app/(main)/accidents-analytics/AnalyticsDashboardImpl.tsx",
    );

    expect(page).toContain('firstParam(params.view) === "flash"');
    expect(dashboard.indexOf("<RiskVisualSummary")).toBeLessThan(
      dashboard.indexOf('title="集計指標"'),
    );
    expect(dashboard).toContain("router.push(");
    expect(dashboard).not.toContain("収録事例中の死亡災害比率");
    expect(dashboard).toContain("事故型条件だけを除いた件数");
  });
});
