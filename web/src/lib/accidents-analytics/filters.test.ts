import { describe, expect, it } from "vitest";
import {
  filterAnalyticsCases,
  getAnalyticsAggregates,
  normalizeOccurrenceTimeBucket,
  normalizeWorkplaceSize,
} from "./aggregators";
import { getAccidentCasesDataset } from "@/data/mock/accident-cases";
import { analyticsToCsv, analyticsToSummaryText } from "./export";
import { loadCombinedCases, type CombinedCase } from "./loader";

function accident(id: string, values: Partial<CombinedCase>): CombinedCase {
  return {
    id,
    occurredOn: "2024-01",
    year: 2024,
    month: 1,
    type: "墜落、転落",
    industry: "建設業",
    industryMedium: null,
    prefecture: null,
    cause: null,
    workplaceSize: null,
    occurrenceTime: null,
    age: null,
    severity: "死亡",
    weekday: null,
    source: "mhlw-deaths-compact",
    ...values,
  };
}

describe("事故統計の交差フィルタ", () => {
  const cases = [
    accident("construction-fall-2024", {}),
    accident("construction-fall-2023", { year: 2023 }),
    accident("manufacturing-caught-2024", {
      industry: "製造業",
      type: "はさまれ、巻き込まれ",
    }),
    accident("curated-construction", { source: "curated", severity: "重傷" }),
  ];

  it("全項目をAND条件で適用し、時刻を2時間帯へ正規化する", () => {
    const detailed = cases.map((item) =>
      item.id === "construction-fall-2024"
        ? {
            ...item,
            month: 1,
            industryMedium: "総合工事業",
            cause: "仮設物、建築物、構築物等",
            workplaceSize: "10～29人",
            occurrenceTime: "9~10",
            prefecture: "東京都",
            age: "40～44歳",
          }
        : item,
    );
    expect(
      filterAnalyticsCases(detailed, {
        industry: "建設業",
        type: "墜落・転落",
        year: 2024,
        month: 1,
        industryMedium: "総合工事業",
        cause: "仮設物、建築物、構築物等",
        workplaceSize: "10～29人",
        occurrenceTime: "8～10",
        prefecture: "東京都",
        age: "40～44歳",
        severity: "死亡",
        source: "mhlw-deaths-compact",
      }).map((item) => item.id),
    ).toEqual(["construction-fall-2024"]);
  });

  it("条件なしでは公式死亡個票のみ、all指定では全ソースを返す", () => {
    expect(filterAnalyticsCases(cases)).toHaveLength(3);
    expect(filterAnalyticsCases(cases, { source: "all" })).toHaveLength(4);
  });

  it("時刻表記を必ず2時間帯へそろえる", () => {
    expect(normalizeOccurrenceTimeBucket("9~10")).toBe("8～10");
    expect(normalizeOccurrenceTimeBucket("10～12")).toBe("10～12");
    expect(normalizeOccurrenceTimeBucket("23~24")).toBe("22～24");
  });

  it("実データ再集計で対象件数・期間・欠損率の分母が一致する", () => {
    const baseline = getAnalyticsAggregates();
    const year = baseline.meta.filterOptions.years[0];
    const filtered = getAnalyticsAggregates({ year });

    expect(filtered.meta.datasetCases).toBe(baseline.meta.filteredCases);
    expect(baseline.meta.filters.source).toBe("official");
    expect(baseline.meta.curatedCases).toBe(0);
    expect(baseline.meta.mhlwDeathsCount).toBe(baseline.meta.filteredCases);
    expect(baseline.meta.filterOptions.severities).toEqual(["死亡"]);
    expect(baseline.meta.filterOptions.occurrenceTimes).toEqual([
      "0～2",
      "2～4",
      "4～6",
      "6～8",
      "8～10",
      "10～12",
      "12～14",
      "14～16",
      "16～18",
      "18～20",
      "20～22",
      "22～24",
    ]);
    expect(filtered.meta.filteredCases).toBeGreaterThan(0);
    expect(filtered.meta.filteredCases).toBeLessThanOrEqual(
      filtered.meta.datasetCases,
    );
    expect(filtered.meta.yearsCovered).toEqual({ from: year, to: year });
    expect(filtered.yearTrend.every((point) => point.year === year)).toBe(true);
    for (const coverage of Object.values(filtered.meta.coverage)) {
      expect(coverage.known + coverage.missing).toBe(
        filtered.meta.filteredCases,
      );
      expect(coverage.missingRatePercent).toBeGreaterThanOrEqual(0);
      expect(coverage.missingRatePercent).toBeLessThanOrEqual(100);
    }
  });
});

describe("想定例を含まない公開データの集計", () => {
  const combined = loadCombinedCases();
  const published = getAccidentCasesDataset();
  const official = combined.filter((item) => item.source !== "curated");

  it("曜日・重傷度の集計前に未照合の事例と想定例を除く", () => {
    expect(published.length).toBeGreaterThan(0);
    expect(published.every((item) => item.provenance === "mhlw")).toBe(true);
    expect(combined.filter((item) => /^(synthetic|preliminary)-/i.test(item.id))).toEqual([]);
    expect(filterAnalyticsCases(combined, { source: "curated" }).map((item) => item.id))
      .toEqual(published.map((item) => item.id));
  });

  it("発生日がない照合済み事例に年や前年比を補わない", () => {
    const result = getAnalyticsAggregates({ source: "curated" });
    expect(result.yearTrend).toEqual([]);
    for (const output of [analyticsToCsv(result), analyticsToSummaryText(result)]) {
      expect(output).toContain("発生年の情報なし");
      expect(output).not.toMatch(/0〜0年|前年比|直近12ヶ月/);
    }
  });

  it.each(getAnalyticsAggregates().meta.filterOptions.sources)(
    "%s の対象件数・グラフ・CSVが公開事例だけで一致する",
    (source) => {
      const includesLibrary = source === "all" || source === "curated";
      const library = includesLibrary ? published : [];
      const deaths = official.filter((item) =>
        source === "official" || source === "all" || source === item.source,
      );
      const expected = library.length + deaths.length;
      const result = getAnalyticsAggregates({ source });
      expect(result.meta.datasetCases).toBe(expected);
      expect(result.meta.filteredCases).toBe(expected);
      expect(result.meta.curatedCases).toBe(library.length);
      expect(result.kpi.curatedTotal).toBe(library.length);
      expect(result.weekdayDistribution.reduce((sum, row) => sum + row.count, 0))
        .toBe(library.filter((item) => /^\d{4}-\d{2}-\d{2}/.test(item.occurredOn)).length);
      for (const row of result.severityBreakdown) {
        expect(row.count).toBe(library.filter((item) => item.severity === row.name).length
          + (row.name === "死亡" ? deaths.length : 0));
      }
      expect(analyticsToCsv(result)).toContain(`対象件数（件）,${expected}`);
    },
  );
});

describe("事業場規模の表記統合", () => {
  it("10～29 / 10~29 を同一表示にし、元の個票は書き換えない", () => {
    expect(normalizeWorkplaceSize("10～29")).toBe("10～29人");
    expect(normalizeWorkplaceSize("10~29人")).toBe("10～29人");
    const records = [
      accident("wave", { workplaceSize: "10～29" }),
      accident("tilde", { workplaceSize: "10~29" }),
    ];
    expect(filterAnalyticsCases(records, { workplaceSize: "10～29人" })).toHaveLength(2);
    expect(records.map((item) => item.workplaceSize)).toEqual(["10～29", "10~29"]);
  });

  it("年度別に統合後の規模別件数が原票の既知件数と一致する", () => {
    const official = loadCombinedCases().filter((item) => item.source !== "curated");
    const years = [...new Set(official.map((item) => item.year))];
    for (const year of years) {
      const raw = official.filter((item) => item.year === year);
      const known = raw.filter((item) => normalizeWorkplaceSize(item.workplaceSize)).length;
      const aggregate = getAnalyticsAggregates({ year });
      expect(aggregate.workplaceSizeRanking.reduce((sum, row) => sum + row.count, 0)).toBe(known);
      expect(aggregate.meta.coverage.workplaceSize.known).toBe(known);
      expect(aggregate.meta.filteredCases).toBe(raw.length);
    }
    const all = getAnalyticsAggregates();
    expect(all.meta.filterOptions.workplaceSizes).toContain("10～29人");
    expect(all.meta.filterOptions.workplaceSizes).not.toContain("10~29");
  });
});
