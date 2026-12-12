/**
 * 事故分析ダッシュボードの出力（柱C-7）。
 * 「月例安全会議の資料に貼る」を完了させるための CSV／要点テキスト生成。
 * 集計値（aggregates）をそのまま転記＝捏造・水増しなし。純関数。
 */
import type { AnalyticsAggregates } from "./types";
import { sectionsToCsv } from "@/lib/export/csv";

export const ANALYTICS_CSV_FILENAME = "accident-analysis.csv";

function jp(n: number): string {
  return n.toLocaleString("ja-JP");
}

function periodLabel({ meta: { yearsCovered } }: AnalyticsAggregates): string {
  return yearsCovered.from > 0 ? `${yearsCovered.from}〜${yearsCovered.to}年` : "発生年の情報なし";
}

function filterLabel(a: AnalyticsAggregates): string {
  const filters = [
    a.meta.filters.industry,
    a.meta.filters.type,
    a.meta.filters.year ? `${a.meta.filters.year}年` : null,
    a.meta.filters.month ? `${a.meta.filters.month}月` : null,
    a.meta.filters.industryMedium,
    a.meta.filters.cause,
    a.meta.filters.workplaceSize,
    a.meta.filters.occurrenceTime,
    a.meta.filters.prefecture,
    a.meta.filters.age,
    a.meta.filters.severity,
    a.meta.filters.source !== "official"
      ? `データ源:${a.meta.filters.source === "curated" ? "照合済み事例" : a.meta.filters.source}`
      : null,
  ].filter(Boolean);
  return filters.length > 0 ? filters.join(" × ") : "公式死亡個票";
}

/** ダッシュボードの主要集計表を1つの CSV へ（Excel で開ける控え・集計用）。 */
export function analyticsToCsv(a: AnalyticsAggregates): string {
  return sectionsToCsv([
    {
      title: "事故分析ダッシュボード サマリー",
      headers: ["項目", "値"],
      rows: [
        ["絞り込み条件", filterLabel(a)],
        ["対象件数（件）", a.meta.filteredCases],
        ["選択データ源の総件数（件）", a.meta.datasetCases],
        ["収録期間", periodLabel(a)],
        ["照合済み事例（件）", a.meta.curatedCases],
        ["厚労省 死亡災害DB（件）", a.meta.mhlwDeathsCount],
        ...(a.yearTrend.length ? [
          [`${a.kpi.recentYearLabel}の事故件数（件）`, a.kpi.recentYearCount],
          ["直近12ヶ月の事故件数（件）", a.kpi.trailing12mCount],
        ] : []),
        ["死亡事例の構成比（%）", a.kpi.fatalRatePercent],
        ["業種欠損率（%）", a.meta.coverage.industry.missingRatePercent],
        ["事故型欠損率（%）", a.meta.coverage.type.missingRatePercent],
        ["発生月欠損率（%）", a.meta.coverage.month.missingRatePercent],
        ...(a.yearTrend.length ? [[
          `前年比 ${a.yoyComparison.previousYear.year}→${a.yoyComparison.currentYear.year}（%）`,
          a.yoyComparison.deltaPercent,
        ]] : []),
      ],
    },
    {
      title: "業種別 事故件数ランキング",
      headers: ["業種", "件数"],
      rows: a.industryRanking.map((x) => [x.name, x.count]),
    },
    {
      title: "事故種類別 件数ランキング",
      headers: ["事故種類", "件数"],
      rows: a.typeRanking.map((x) => [x.name, x.count]),
    },
    {
      title: "業種別 死亡率",
      headers: ["業種", "総数", "うち死亡", "死亡率（%）"],
      rows: a.industryDeathRate.map((x) => [
        x.industry,
        x.total,
        x.fatal,
        x.rate,
      ]),
    },
    {
      title: "年別 事故件数推移",
      headers: ["年", "件数"],
      rows: a.yearTrend.map((x) => [x.year, x.count]),
    },
    {
      title: "起因物 ランキング",
      headers: ["起因物", "件数"],
      rows: a.causeRanking.map((x) => [x.name, x.count]),
    },
    {
      title: "都道府県別 死亡災害",
      headers: ["都道府県", "件数"],
      rows: a.prefectureRanking.map((x) => [x.name, x.count]),
    },
  ]);
}

/** 会議資料に貼る「要点」プレーンテキスト（デカ数字の結論＋TOP3）。 */
export function analyticsToSummaryText(a: AnalyticsAggregates): string {
  const top3i = a.kpi.riskiestIndustries
    .map((x, i) => `${i + 1}.${x.name}(${jp(x.count)}件)`)
    .join("　");
  const top3t = a.kpi.riskiestTypes
    .map((x, i) => `${i + 1}.${x.name}(${jp(x.count)}件)`)
    .join("　");
  const delta = `${a.yoyComparison.deltaPercent > 0 ? "+" : ""}${a.yoyComparison.deltaPercent}%`;
  return [
    `【事故統計サマリー】${filterLabel(a)}・対象${jp(a.meta.filteredCases)}件（全${jp(a.meta.datasetCases)}件）`,
    `収録期間：${periodLabel(a)}`,
    ...(a.yearTrend.length ? [`${a.kpi.recentYearLabel}の事故件数：${jp(a.kpi.recentYearCount)}件（前年比 ${delta}）`] : []),
    `死亡事例の構成比：${a.kpi.fatalRatePercent}%`,
    `収録件数上位業種TOP3：${top3i}`,
    `事故種類TOP3：${top3t}`,
    `注記：数値は収録事例内の構成比・件数であり、発生率やリスクの高さを示すものではありません。`,
    `出典：安全AIポータル 事故分析ダッシュボード`,
  ].join("\n");
}
