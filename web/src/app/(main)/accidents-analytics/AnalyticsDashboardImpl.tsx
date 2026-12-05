"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { X } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CardGrid, PageContainer, Section, Stack } from "@/components/layout";
import { LazyChart } from "@/components/charts/lazy-chart";
import { DataExportToolbar } from "@/components/accidents/data-export-toolbar";
import type {
  AnalyticsAggregates,
  NameCount,
} from "@/lib/accidents-analytics/types";
import type { TypeComposition } from "@/lib/accidents-analytics";
import {
  ANALYTICS_CSV_FILENAME,
  analyticsToCsv,
  analyticsToSummaryText,
} from "@/lib/accidents-analytics/export";
import { buildCaseSearchLink } from "@/lib/accidents-analytics/case-search-link";

const PALETTE = [
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#0ea5e9",
  "#6366f1",
  "#a855f7",
  "#ec4899",
  "#14b8a6",
  "#84cc16",
  "#f59e0b",
  "#0891b2",
];

type AnalyticsDashboardProps = {
  aggregates: AnalyticsAggregates;
  typeComposition: TypeComposition | null;
};

type FilterState = {
  industry: string;
  type: string;
  year: string;
  month: string;
  industryMedium: string;
  cause: string;
  workplaceSize: string;
  occurrenceTime: string;
  prefecture: string;
  age: string;
  severity: string;
  source: string;
};

const SOURCE_LABELS: Record<string, string> = {
  official: "公式死亡個票（既定）",
  "mhlw-deaths-compact": "厚労省 死亡災害 2019〜2023",
  "mhlw-deaths-2024": "厚労省 死亡災害 2024",
  curated: "編集済み事例",
  all: "全ソース",
};

function FilterSelect({
  id,
  label,
  value,
  allLabel,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  allLabel: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex min-w-0 flex-col">
      <label htmlFor={id} className="mb-1 text-[11px] font-semibold text-slate-600">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-[44px] min-w-0 rounded-md border border-slate-300 bg-white transition-transform active:scale-[0.97] motion-reduce:transform-none motion-reduce:active:scale-100 px-2 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
      >
        <option value="">{allLabel}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function formatNumber(n: number): string {
  return n.toLocaleString("ja-JP");
}

function yearRangeLabel(years: number[]): string {
  if (!years.length) return "該当期間なし";
  const first = Math.min(...years);
  const last = Math.max(...years);
  return first === last ? first + "年" : first + "〜" + last + "年";
}

function KpiCard({
  label,
  value,
  note,
  tone = "default",
}: {
  label: string;
  value: string;
  note?: string;
  tone?: "default" | "rose" | "amber" | "emerald" | "sky";
}) {
  const toneClass: Record<typeof tone, string> = {
    default: "border-slate-200 bg-white text-slate-900",
    rose: "border-rose-200 bg-rose-50 text-rose-900",
    amber: "border-amber-200 bg-amber-50 text-amber-900",
    emerald: "border-emerald-200 bg-emerald-50 text-emerald-900",
    sky: "border-sky-200 bg-sky-50 text-sky-900",
  };
  return (
    <div className={`rounded-lg border p-3 sm:p-4 ${toneClass[tone]}`}>
      <div className="text-[11px] font-semibold tracking-wide text-slate-500 sm:text-xs">
        {label}
      </div>
      <div className="mt-1 text-xl font-bold tabular-nums sm:text-2xl">
        {value}
      </div>
      {note ? (
        <div className="mt-1 text-[11px] text-slate-500 sm:text-xs">{note}</div>
      ) : null}
    </div>
  );
}

function ChartCard({
  title,
  children,
  height = 260,
}: {
  title: string;
  children: React.ReactNode;
  height?: number;
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 sm:p-4">
      <h3 className="text-sm font-bold text-slate-900 sm:text-base">{title}</h3>
      <LazyChart className="mt-3" style={{ width: "100%", height }}>
        <ResponsiveContainer
          width="100%"
          height="100%"
          initialDimension={{ width: 0, height }}
        >
          {children as React.ReactElement}
        </ResponsiveContainer>
      </LazyChart>
    </div>
  );
}

function RiskVisualSummary({
  typeComposition,
  seasonality,
  yearTrend,
}: {
  typeComposition: TypeComposition | null;
  seasonality: NameCount[];
  yearTrend: Array<{ year: string; count: number }>;
}) {
  const maxMonthCount = Math.max(0, ...seasonality.map((item) => item.count));
  const clampedTypeShare = typeComposition
    ? Math.min(100, Math.max(0, typeComposition.percent))
    : null;

  return (
    <section
      aria-labelledby="risk-visual-summary-title"
      className="rounded-xl border border-slate-200 bg-slate-50 p-3 sm:p-4"
      data-testid="analytics-visual-summary"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2
            id="risk-visual-summary-title"
            className="text-base font-bold text-slate-950 sm:text-lg"
          >
            事故の傾向
          </h2>
        </div>
      </div>

      <div className="mt-2 grid gap-2 lg:grid-cols-3">
        <div className="rounded-lg border border-rose-200 bg-white p-3">
          {typeComposition && clampedTypeShare !== null ? (
            <>
              <p className="text-xs font-semibold text-slate-600">
                {typeComposition.label}の構成比
              </p>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <p className="text-3xl font-black tabular-nums text-rose-700">
                  {typeComposition.percent}%
                </p>
                <p className="text-[10px] text-slate-500">
                  {formatNumber(typeComposition.count)} / {formatNumber(typeComposition.denominator)}件
                </p>
              </div>
              <div
                role="meter"
                aria-label={`${typeComposition.label}の構成比`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={clampedTypeShare}
                aria-valuetext={`${typeComposition.percent}%、${typeComposition.count}件 / 比較母集団${typeComposition.denominator}件`}
                className="mt-2 h-4 overflow-hidden rounded-full bg-slate-200"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-rose-600"
                  style={{ width: `${clampedTypeShare}%` }}
                />
              </div>
            </>
          ) : (
            <div className="flex min-h-28 items-center justify-center rounded-md bg-amber-50 p-3 text-center text-xs font-semibold text-amber-950">
              構成比なし
            </div>
          )}
          <p className="mt-1.5 text-[11px] text-slate-600">件数の割合。発生率ではありません。</p>
        </div>

        <div className="rounded-lg border border-orange-200 bg-white p-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">月別件数</h3>
          </div>
          <div className="mt-2 grid grid-cols-4 gap-1" role="list" aria-label="月別の事故件数">
            {seasonality.map((item) => {
              const intensity =
                maxMonthCount === 0 ? 0 : item.count / maxMonthCount;
              return (
                <div
                  key={item.name}
                  role="listitem"
                  aria-label={`${item.name} ${formatNumber(item.count)}件`}
                  className="min-w-0 rounded-md border border-orange-100 px-1 py-1.5 text-center"
                  style={{
                    backgroundColor: intensity > 0.66 ? "#9a3412" : intensity > 0.33 ? "#fed7aa" : "#ffedd5",
                    color: intensity > 0.66 ? "#ffffff" : "#7c2d12",
                  }}
                >
                  <div className="text-[10px] font-bold">{item.name}</div>
                  <div className="mt-0.5 text-sm font-black tabular-nums">
                    {formatNumber(item.count)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-lg border border-sky-200 bg-white p-3" data-testid="analytics-year-trend">
          <h3 className="text-sm font-bold text-slate-900">年別推移</h3>
          {yearTrend.length > 0 ? (
            <LazyChart className="mt-1" style={{ width: "100%", height: 142 }}>
              <LineChart
                width={320}
                height={142}
                style={{ width: "100%", maxWidth: "100%", height: 142 }}
                data={yearTrend}
                margin={{ top: 8, right: 8, bottom: 0, left: -24 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="year" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip formatter={(value) => [`${formatNumber(Number(value))}件`, "件数"]} />
                <Line type="monotone" dataKey="count" stroke="#0369a1" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </LazyChart>
          ) : (
            <div className="mt-2 flex min-h-28 items-center justify-center rounded-md bg-amber-50 p-3 text-center text-xs font-semibold text-amber-950">
              年別データなし
            </div>
          )}
        </div>
      </div>

      <details className="mt-2 rounded-lg border border-slate-200 bg-white p-3">
        <summary className="min-h-11 cursor-pointer content-center text-xs font-bold text-slate-800 transition-transform active:scale-[0.97] motion-reduce:transform-none motion-reduce:active:scale-100">
          数値表
        </summary>
        <div className="mt-3 overflow-x-auto" role="region" aria-label="視覚サマリーの代替データ表">
          <table className="min-w-full border-collapse text-xs">
            <caption className="sr-only">事故型構成比、月別件数、年別件数</caption>
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-500">
                <th scope="col" className="whitespace-nowrap px-2 py-2">指標</th>
                <th scope="col" className="whitespace-nowrap px-2 py-2 text-right">値</th>
              </tr>
            </thead>
            <tbody>
              {typeComposition ? (
                <tr className="border-b border-slate-100">
                  <th scope="row" className="whitespace-nowrap px-2 py-2 text-left font-semibold">{typeComposition.label}の構成比</th>
                  <td className="whitespace-nowrap px-2 py-2 text-right tabular-nums">{typeComposition.percent}%（{formatNumber(typeComposition.count)}/{formatNumber(typeComposition.denominator)}件）</td>
                </tr>
              ) : null}
              {seasonality.map((item) => (
                <tr key={item.name} className="border-b border-slate-100 last:border-0">
                  <th scope="row" className="whitespace-nowrap px-2 py-2 text-left font-semibold">{item.name}</th>
                  <td className="whitespace-nowrap px-2 py-2 text-right tabular-nums">{formatNumber(item.count)}件</td>
                  </tr>
              ))}
              {yearTrend.map((item) => (
                <tr key={item.year} className="border-b border-slate-100 last:border-0">
                  <th scope="row" className="whitespace-nowrap px-2 py-2 text-left font-semibold">{item.year}年</th>
                  <td className="whitespace-nowrap px-2 py-2 text-right tabular-nums">{formatNumber(item.count)}件</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}

export function AnalyticsDashboardImpl({
  aggregates,
  typeComposition,
}: AnalyticsDashboardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const filterState: FilterState = {
    industry: aggregates.meta.filters.industry ?? "",
    type: aggregates.meta.filters.type ?? "",
    year: aggregates.meta.filters.year
      ? String(aggregates.meta.filters.year)
      : "",
    month: aggregates.meta.filters.month
      ? String(aggregates.meta.filters.month)
      : "",
    industryMedium: aggregates.meta.filters.industryMedium ?? "",
    cause: aggregates.meta.filters.cause ?? "",
    workplaceSize: aggregates.meta.filters.workplaceSize ?? "",
    occurrenceTime: aggregates.meta.filters.occurrenceTime ?? "",
    prefecture: aggregates.meta.filters.prefecture ?? "",
    age: aggregates.meta.filters.age ?? "",
    severity: aggregates.meta.filters.severity ?? "",
    source: aggregates.meta.filters.source,
  };
  const industryFilter = filterState.industry;
  const typeFilter = filterState.type;
  const yearFilter = filterState.year;
  const caseSearch = buildCaseSearchLink(aggregates.meta.filters);

  const replaceFilters = (changes: Partial<FilterState>) => {
    const next = { ...filterState, ...changes };
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(next)) {
      if (!value || (key === "source" && value === "official")) continue;
      params.set(key, value);
    }
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const replaceFilter = (key: keyof FilterState, value: string) => {
    replaceFilters({ ...filterState, [key]: value });
  };

  const industryOptions = useMemo(
    () => aggregates.meta.filterOptions.industries,
    [aggregates.meta.filterOptions.industries],
  );
  const typeOptions = useMemo(
    () => aggregates.meta.filterOptions.types,
    [aggregates.meta.filterOptions.types],
  );
  const yearOptions = aggregates.meta.filterOptions.years;
  const activeFilters = [
    ["industry", "業種", filterState.industry],
    ["type", "事故型", filterState.type],
    ["year", "年", filterState.year && `${filterState.year}年`],
    ["month", "月", filterState.month && `${filterState.month}月`],
    ["industryMedium", "中分類", filterState.industryMedium],
    ["cause", "起因物", filterState.cause],
    ["workplaceSize", "事業場規模", filterState.workplaceSize],
    ["occurrenceTime", "時間帯", filterState.occurrenceTime],
    ["prefecture", "都道府県", filterState.prefecture],
    ["age", "年齢", filterState.age],
    ["severity", "重傷度", filterState.severity],
    [
      "source",
      "データ源",
      filterState.source !== "official" ? SOURCE_LABELS[filterState.source] : "",
    ],
  ].filter((item) => item[2]) as Array<[keyof FilterState, string, string]>;

  const yearTrendData = aggregates.yearTrend.map((y) => ({
    year: String(y.year),
    count: y.count,
  }));

  const monthTrend = aggregates.monthTrendRecent5y.map((m) => ({
    month: m.month,
    count: m.count,
  }));

  const seasonalityData = aggregates.seasonalityByMonth.map((s) => ({
    name: s.name,
    count: s.count,
  }));

  const quarterData = aggregates.seasonalityByQuarter;

  const weekdayData = aggregates.weekdayDistribution.map((w) => ({
    name: w.weekday,
    count: w.count,
  }));

  const industryRankTop12 = aggregates.industryRanking.slice(0, 12);
  const typeRankTop10 = aggregates.typeRanking.slice(0, 10);

  const industryDeathRate = aggregates.industryDeathRate.slice(0, 10);

  const typeTrend = useMemo(() => {
    return aggregates.typeTrendByYear.years.map((year, idx) => {
      const row: Record<string, number | string> = { year: String(year) };
      for (const s of aggregates.typeTrendByYear.series) {
        row[s.type] = s.values[idx] ?? 0;
      }
      return row;
    });
  }, [aggregates.typeTrendByYear]);

  const causeTop = aggregates.causeRanking;
  const occurrenceTime = aggregates.occurrenceTimeDistribution;
  const ageDistribution = aggregates.ageDistribution;
  const workplaceSize = aggregates.workplaceSizeRanking;
  const severityBreakdown = aggregates.severityBreakdown.filter(
    (s) => s.count > 0,
  );
  const prefectureTop15 = aggregates.prefectureRanking.slice(0, 15);

  const fullDbYearTrend = aggregates.fullDbYearTrend.map((y) => ({
    year: String(y.year),
    count: y.count,
  }));
  const fullDbIndustryTop10 = aggregates.fullDbIndustryRanking.slice(0, 10);

  const yoy = aggregates.yoyComparison;
  const periodLabel =
    aggregates.meta.yearsCovered.from > 0
      ? aggregates.meta.yearsCovered.from === aggregates.meta.yearsCovered.to
        ? `${aggregates.meta.yearsCovered.from}年`
        : `${aggregates.meta.yearsCovered.from}〜${aggregates.meta.yearsCovered.to}年`
      : "該当期間なし";
  const filterLabel = [
    industryFilter || "全業種",
    ...activeFilters.filter(([key]) => key !== "industry" && key !== "year").map(([, , value]) => value),
    yearFilter ? String(yearFilter) + "年" : periodLabel,
    formatNumber(aggregates.meta.filteredCases) + "件",
  ].join("・");
  const resetFilters = () => {
    replaceFilters({
      industry: "",
      type: "",
      year: "",
      month: "",
      industryMedium: "",
      cause: "",
      workplaceSize: "",
      occurrenceTime: "",
      prefecture: "",
      age: "",
      severity: "",
      source: "official",
    });
  };

  // 柱C-7: 会議資料への持ち出し（CSV/要点コピー）。集計値そのままを文字列化。
  const exportCsv = useMemo(() => analyticsToCsv(aggregates), [aggregates]);
  const exportText = useMemo(
    () => analyticsToSummaryText(aggregates),
    [aggregates],
  );

  return (
    <PageContainer width="full" paddingX="default" paddingY="tight">
      <Stack className="space-y-4 sm:space-y-6">
        {/* ===== Filter bar ===== */}
        <section
          id="detail-charts"
          className="scroll-mt-4 rounded-lg border border-slate-200 bg-slate-50 p-2.5 sm:p-3"
        >
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <h2 className="shrink-0 text-sm font-black text-slate-950">絞り込み</h2>
            <p data-testid="analytics-filter-summary" aria-live="polite" className="text-right text-xs font-bold tabular-nums text-rose-800">{filterLabel}</p>
          </div>
          <div className="grid grid-cols-3 items-end gap-2">
            <div className="flex min-w-0 flex-col">
              <label
                htmlFor="industry-filter"
                className="mb-1 text-[11px] font-semibold text-slate-600"
              >
                業種
              </label>
              <select
                id="industry-filter"
                value={industryFilter}
                onChange={(e) =>
                  replaceFilters({
                    industry: e.target.value,
                    type: typeFilter,
                    year: yearFilter,
                  })
                }
                className="min-h-[44px] min-w-0 rounded-md border border-slate-300 bg-white transition-transform active:scale-[0.97] motion-reduce:transform-none motion-reduce:active:scale-100 px-1.5 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                <option value="">全業種</option>
                {industryOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex min-w-0 flex-col">
              <label
                htmlFor="type-filter"
                className="mb-1 text-[11px] font-semibold text-slate-600"
              >
                事故型
              </label>
              <select
                id="type-filter"
                value={typeFilter}
                onChange={(e) =>
                  replaceFilters({
                    industry: industryFilter,
                    type: e.target.value,
                    year: yearFilter,
                  })
                }
                className="min-h-[44px] min-w-0 rounded-md border border-slate-300 bg-white transition-transform active:scale-[0.97] motion-reduce:transform-none motion-reduce:active:scale-100 px-1.5 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                <option value="">全種類</option>
                {typeOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex min-w-0 flex-col">
              <label
                htmlFor="year-filter"
                className="mb-1 text-[11px] font-semibold text-slate-600"
              >
                年
              </label>
              <select
                id="year-filter"
                value={yearFilter}
                onChange={(e) =>
                  replaceFilters({
                    industry: industryFilter,
                    type: typeFilter,
                    year: e.target.value,
                  })
                }
                className="min-h-[44px] min-w-0 rounded-md border border-slate-300 bg-white transition-transform active:scale-[0.97] motion-reduce:transform-none motion-reduce:active:scale-100 px-1.5 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                <option value="">全期間</option>
                {yearOptions.map((year) => (
                  <option key={year} value={String(year)}>
                    {year}年
                  </option>
                ))}
              </select>
            </div>
          </div>
          <details className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-2.5">
            <summary className="min-h-11 cursor-pointer content-center text-sm font-bold text-slate-800 transition-transform active:scale-[0.97] motion-reduce:transform-none motion-reduce:active:scale-100">
              詳細条件
            </summary>
            <div className="grid gap-3 pb-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              <FilterSelect id="month-filter" label="発生月" value={filterState.month} allLabel="全月" options={aggregates.meta.filterOptions.months.map((month) => ({ value: String(month), label: `${month}月` }))} onChange={(value) => replaceFilter("month", value)} />
              <FilterSelect id="industry-medium-filter" label="業種中分類" value={filterState.industryMedium} allLabel="全中分類" options={aggregates.meta.filterOptions.industryMediums.map((value) => ({ value, label: value }))} onChange={(value) => replaceFilter("industryMedium", value)} />
              <FilterSelect id="cause-filter" label="起因物" value={filterState.cause} allLabel="全起因物" options={aggregates.meta.filterOptions.causes.map((value) => ({ value, label: value }))} onChange={(value) => replaceFilter("cause", value)} />
              <FilterSelect id="workplace-size-filter" label="事業場規模" value={filterState.workplaceSize} allLabel="全規模" options={aggregates.meta.filterOptions.workplaceSizes.map((value) => ({ value, label: value }))} onChange={(value) => replaceFilter("workplaceSize", value)} />
              <FilterSelect id="occurrence-time-filter" label="発生時間帯（2時間）" value={filterState.occurrenceTime} allLabel="全時間帯" options={aggregates.meta.filterOptions.occurrenceTimes.map((value) => ({ value, label: value }))} onChange={(value) => replaceFilter("occurrenceTime", value)} />
              <FilterSelect id="prefecture-filter" label="都道府県" value={filterState.prefecture} allLabel="全国" options={aggregates.meta.filterOptions.prefectures.map((value) => ({ value, label: value }))} onChange={(value) => replaceFilter("prefecture", value)} />
              <FilterSelect id="age-filter" label="年齢" value={filterState.age} allLabel="全年齢" options={aggregates.meta.filterOptions.ages.map((value) => ({ value, label: value }))} onChange={(value) => replaceFilter("age", value)} />
              <FilterSelect id="severity-filter" label="重傷度" value={filterState.severity} allLabel="全重傷度" options={aggregates.meta.filterOptions.severities.map((value) => ({ value, label: value }))} onChange={(value) => replaceFilter("severity", value)} />
              <FilterSelect id="source-filter" label="データ源" value={filterState.source} allLabel="公式死亡個票（既定）" options={aggregates.meta.filterOptions.sources.map((value) => ({ value, label: SOURCE_LABELS[value] ?? value }))} onChange={(value) => replaceFilter("source", value || "official")} />
            </div>
          </details>
          {activeFilters.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5" aria-label="適用中の条件">
              {activeFilters.map(([key, label, value]) => (
                <button key={key} type="button" onClick={() => replaceFilter(key, key === "source" ? "official" : "")} className="inline-flex min-h-11 items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 text-xs font-bold text-emerald-900 hover:bg-emerald-100 transition-transform active:scale-[0.97] motion-reduce:transform-none motion-reduce:active:scale-100" aria-label={label + " " + value + " を解除"}>
                  {value}<X className="h-3 w-3" aria-hidden="true" />
                </button>
              ))}
              <button type="button" onClick={resetFilters} className="min-h-11 px-2 text-xs font-bold text-slate-600 underline transition-transform active:scale-[0.97] motion-reduce:transform-none motion-reduce:active:scale-100">すべて解除</button>
            </div>
          )}
        </section>
        <RiskVisualSummary
          typeComposition={typeComposition}
          seasonality={seasonalityData}
          yearTrend={yearTrendData}
        />
        <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-3">
          <div data-testid="analytics-case-handoff">
            <Link href={caseSearch.href} className="inline-flex min-h-11 items-center text-sm font-bold text-sky-800 underline underline-offset-2 transition-transform active:scale-[0.97] motion-reduce:transform-none motion-reduce:active:scale-100">
              この条件で事例検索
            </Link>
          </div>
          <DataExportToolbar
            filename={ANALYTICS_CSV_FILENAME}
            csv={exportCsv}
            text={exportText}
            shareTitle="事故分析ダッシュボード"
            showLead={false}
          />
        </div>
        <details className="rounded-lg border border-slate-200 bg-white p-3">
          <summary className="min-h-11 cursor-pointer content-center text-sm font-bold text-slate-800 transition-transform active:scale-[0.97] motion-reduce:transform-none motion-reduce:active:scale-100">詳細グラフ</summary>
          <div className="mt-4 space-y-6">
        {/* ===== KPI summary ===== */}
        <Section
          title="集計指標"

          spacing="tight"
        >
          <CardGrid cols={2} gap="md">
            <KpiCard
              label={`${aggregates.kpi.recentYearLabel}の事故件数`}
              value={`${formatNumber(aggregates.kpi.recentYearCount)} 件`}
              note={yearFilter ? "選択年の対象件数" : "選択データ源の最新年"}
              tone="rose"
            />
            <KpiCard
              label={yearFilter ? "選択年（月情報あり）" : "直近12ヶ月"}
              value={`${formatNumber(aggregates.kpi.trailing12mCount)} 件`}
              note={
                yearFilter ? "月を特定できる事例の累計" : "月次推移から累計"
              }
              tone="amber"
            />
          </CardGrid>
          <CardGrid cols={2} gap="md" className="mt-3">
            <div className="rounded-lg border border-slate-200 bg-white p-3 sm:p-4">
              <div className="text-[11px] font-semibold tracking-wide text-slate-500 sm:text-xs">
                収録件数の多い業種 TOP3
              </div>
              <ol className="mt-2 space-y-1.5">
                {aggregates.kpi.riskiestIndustries.map((ind, idx) => (
                  <li
                    key={ind.name}
                    className="flex items-center justify-between gap-2 text-sm"
                  >
                    <span className="flex items-center gap-2">
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-rose-100 text-[11px] font-bold text-rose-700">
                        {idx + 1}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {ind.name}
                      </span>
                    </span>
                    <span className="tabular-nums text-slate-600">
                      {formatNumber(ind.count)} 件
                    </span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-3 sm:p-4">
              <div className="text-[11px] font-semibold tracking-wide text-slate-500 sm:text-xs">
                事故種類 TOP3
              </div>
              <ol className="mt-2 space-y-1.5">
                {aggregates.kpi.riskiestTypes.map((ty, idx) => (
                  <li
                    key={ty.name}
                    className="flex items-center justify-between gap-2 text-sm"
                  >
                    <span className="flex items-center gap-2">
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-amber-100 text-[11px] font-bold text-amber-700">
                        {idx + 1}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {ty.name}
                      </span>
                    </span>
                    <span className="tabular-nums text-slate-600">
                      {formatNumber(ty.count)} 件
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </CardGrid>
        </Section>

        {/* ===== Section 1: Time-series ===== */}
        <Section
          title="時系列分析"

          spacing="tight"
        >
          <CardGrid cols={2} gap="md">
            <ChartCard
              title="年別 事故件数推移"

            >
              <LineChart
                data={yearTrendData}
                margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => formatNumber(Number(v))} />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="#dc2626"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ChartCard>

            <ChartCard
              title="月別 事故件数推移（直近5年）"

            >
              <LineChart
                data={monthTrend}
                margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 9 }}
                  interval={"preserveStartEnd"}
                />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => formatNumber(Number(v))} />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="#0891b2"
                  strokeWidth={1.5}
                  dot={false}
                />
              </LineChart>
            </ChartCard>

            <ChartCard
              title="月別 季節性（合算）"

            >
              <BarChart data={seasonalityData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => formatNumber(Number(v))} />
                <Bar dataKey="count" fill="#f97316" />
              </BarChart>
            </ChartCard>

            <ChartCard title="四半期別集計">
              <BarChart data={quarterData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => formatNumber(Number(v))} />
                <Bar dataKey="count" fill="#22c55e" />
              </BarChart>
            </ChartCard>
          </CardGrid>

          {weekdayData.some((w) => w.count > 0) && (
            <ChartCard
              title="曜日別 分布"

              height={220}
            >
              <BarChart data={weekdayData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => formatNumber(Number(v))} />
                <Bar dataKey="count" fill="#6366f1" />
              </BarChart>
            </ChartCard>
          )}
        </Section>

        {/* ===== Section 2: Industry ===== */}
        <Section
          title="業種分析"

          spacing="tight"
        >
          <CardGrid cols={2} gap="md">
            <ChartCard title="業種別 事故件数 TOP12" height={360}>
              <BarChart
                data={industryRankTop12}
                layout="vertical"
                margin={{ left: 24 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={88}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip formatter={(v) => formatNumber(Number(v))} />
                <Bar dataKey="count" fill="#dc2626" />
              </BarChart>
            </ChartCard>

            <ChartCard
              title="業種別の死亡事例割合"

              height={360}
            >
              <BarChart
                data={industryDeathRate}
                layout="vertical"
                margin={{ left: 24 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11 }}
                  domain={[0, "dataMax"]}
                  unit="%"
                />
                <YAxis
                  type="category"
                  dataKey="industry"
                  width={88}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip
                  formatter={(value, name) => {
                    if (name === "rate")
                      return [`${Number(value)}%`, "収録事例中の割合"];
                    return [formatNumber(Number(value)), String(name)];
                  }}
                />
                <Bar dataKey="rate" fill="#ef4444" />
              </BarChart>
            </ChartCard>
          </CardGrid>

          <div className="rounded-lg border border-slate-200 bg-white p-3 sm:p-4">
            <h3 className="text-sm font-bold text-slate-900 sm:text-base">
              業種 × 事故種類 クロス分析
            </h3>
            <CrossHeatmap matrix={aggregates.industryTypeMatrix} />
          </div>
        </Section>

        {/* ===== Section 3: Accident type ===== */}
        <Section
          title="事故種類分析"

          spacing="tight"
        >
          <CardGrid cols={2} gap="md">
            <ChartCard title="事故種類別 件数 TOP10" height={360}>
              <BarChart
                data={typeRankTop10}
                layout="vertical"
                margin={{ left: 24 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={104}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip formatter={(v) => formatNumber(Number(v))} />
                <Bar dataKey="count" fill="#f59e0b" />
              </BarChart>
            </ChartCard>

            <ChartCard title="事故種類 TOP5 の年次トレンド" height={360}>
              <LineChart data={typeTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => formatNumber(Number(v))} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {aggregates.typeTrendByYear.series.map((s, idx) => (
                  <Line
                    key={s.type}
                    type="monotone"
                    dataKey={s.type}
                    stroke={PALETTE[idx % PALETTE.length]}
                    strokeWidth={1.5}
                    dot={{ r: 2 }}
                  />
                ))}
              </LineChart>
            </ChartCard>
          </CardGrid>
        </Section>

        {/* ===== Section 4: Region / scale ===== */}
        <Section
          title="地域・事業規模分析"

          spacing="tight"
        >
          <CardGrid cols={2} gap="md">
            <ChartCard
              title="都道府県別 死亡災害 TOP15"

              height={360}
            >
              <BarChart
                data={prefectureTop15}
                layout="vertical"
                margin={{ left: 24 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={64}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip formatter={(v) => formatNumber(Number(v))} />
                <Bar dataKey="count" fill="#0ea5e9" />
              </BarChart>
            </ChartCard>

            <ChartCard
              title="事業所規模別 分布"

              height={360}
            >
              <BarChart
                data={workplaceSize}
                layout="vertical"
                margin={{ left: 24 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={80}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip formatter={(v) => formatNumber(Number(v))} />
                <Bar dataKey="count" fill="#8b5cf6" />
              </BarChart>
            </ChartCard>
          </CardGrid>
        </Section>

        {/* ===== Section 5: Detail (cause / time / age / severity) ===== */}
        <DetailsSection
          causeTop={causeTop}
          occurrenceTime={occurrenceTime}
          ageDistribution={ageDistribution}
          severityBreakdown={severityBreakdown}
        />

        {/* ===== Section 6: Comparison ===== */}
        <Section
          title="比較分析"

          spacing="tight"
        >
          <CardGrid cols={3} gap="md">
            <KpiCard
              label={`${yoy.previousYear.year}年`}
              value={`${formatNumber(yoy.previousYear.count)} 件`}
              note="前年（統合データセット）"
            />
            <KpiCard
              label={`${yoy.currentYear.year}年`}
              value={`${formatNumber(yoy.currentYear.count)} 件`}
              note="最新年（統合データセット）"
              tone="rose"
            />
            <KpiCard
              label="前年比"
              value={`${yoy.deltaPercent > 0 ? "+" : ""}${yoy.deltaPercent}%`}
              note={yoy.deltaPercent >= 0 ? "増加" : "減少"}
              tone={yoy.deltaPercent >= 0 ? "rose" : "emerald"}
            />
          </CardGrid>

          <CardGrid cols={2} gap="md">
            <ChartCard
              title="厚労省 全件DB 年別推移（参照軸）"

            >
              <LineChart data={fullDbYearTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => formatNumber(Number(v))} />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="#6366f1"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ChartCard>

            <ChartCard
              title="厚労省 全件DB 業種別 TOP10（参照軸）"

              height={320}
            >
              <BarChart
                data={fullDbIndustryTop10}
                layout="vertical"
                margin={{ left: 24 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={88}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip formatter={(v) => formatNumber(Number(v))} />
                <Bar dataKey="count" fill="#6366f1" />
              </BarChart>
            </ChartCard>
          </CardGrid>
        </Section>

          </div>
        </details>
        <details className="rounded-lg border border-slate-200 bg-white p-3">
          <summary className="min-h-11 cursor-pointer content-center text-sm font-bold text-slate-800 transition-transform active:scale-[0.97] motion-reduce:transform-none motion-reduce:active:scale-100">数え方と出典</summary>
          <ul className="list-disc space-y-1 pl-5 text-xs text-slate-700">
            <li>母集団：{SOURCE_LABELS[aggregates.meta.filters.source]} {formatNumber(aggregates.meta.datasetCases)}件（{yearRangeLabel(yearOptions)}）。編集済み事例はデータ源で選んだ場合だけ含めます。</li>
            <li>構成比の分母は、同じ業種・年・データ源などで事故型条件だけを除いた件数。死亡事例割合の分母は、業種ごとの収録件数です。</li>
            <li>各図は該当項目の欠損値を除いて集計します。</li>
            <li>都道府県・年齢は厚労省2024年データ（739件）の範囲で集計します。</li>
            <li>曜日は日付詳細のある編集済み事例、重傷度は編集済み事例から集計します。厚労省の収録個票は死亡災害です。</li>
            <li>長期参照は厚労省全件DB（2006〜2021年・{formatNumber(aggregates.meta.mhlwFullDbCount)}件）の事前集計で、絞り込み対象外です。</li>
            <li>事例検索は別のデータベースです。統計の対象件数と事例検索の件数は一致しません。</li>
            {caseSearch.transferred.length > 0 && <li>引き継ぐ条件：{caseSearch.transferred.join(" / ")}</li>}
            {caseSearch.omitted.length > 0 && <li>引き継げない条件：{caseSearch.omitted.join(" / ")}</li>}
          </ul>
          <div className="flex flex-wrap gap-x-4 text-xs">
            <a className="inline-flex min-h-11 items-center text-sky-800 underline transition-transform active:scale-[0.97] motion-reduce:transform-none motion-reduce:active:scale-100" href="https://anzeninfo.mhlw.go.jp/anzen_pg/SIB_FND.html" target="_blank" rel="noopener noreferrer">厚生労働省・死亡災害データベース</a>
            <Link className="inline-flex min-h-11 items-center text-sky-800 underline transition-transform active:scale-[0.97] motion-reduce:transform-none motion-reduce:active:scale-100" href="/about/quality">出典・確認状態</Link>
          </div>
          <table className="my-3 w-full text-xs">
            <caption className="text-left font-bold">現在の対象事例のデータ充足</caption>
            <thead><tr><th scope="col" className="text-left">項目</th><th scope="col">確認可能</th><th scope="col">欠損</th></tr></thead>
            <tbody>{([
              ["業種", aggregates.meta.coverage.industry],
              ["事故型", aggregates.meta.coverage.type],
              ["発生月", aggregates.meta.coverage.month],
              ["都道府県", aggregates.meta.coverage.prefecture],
              ["年齢", aggregates.meta.coverage.age],
            ] as const).map(([label, coverage]) => <tr key={label}><th scope="row" className="text-left">{label}</th><td className="text-center">{formatNumber(coverage.known)}件</td><td className="text-center">{formatNumber(coverage.missing)}件</td></tr>)}</tbody>
          </table>
        </details>
      </Stack>
    </PageContainer>
  );
}

function DetailsSection({
  causeTop,
  occurrenceTime,
  ageDistribution,
  severityBreakdown,
}: {
  causeTop: NameCount[];
  occurrenceTime: NameCount[];
  ageDistribution: NameCount[];
  severityBreakdown: NameCount[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <Section
      title="詳細分析"

      spacing="tight"
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="min-h-[44px] rounded-md border border-slate-300 bg-white transition-transform active:scale-[0.97] motion-reduce:transform-none motion-reduce:active:scale-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        aria-expanded={open}
      >
        {open ? "詳細項目を折りたたむ ▲" : "詳細項目を展開 ▼"}
      </button>

      {open && (
        <CardGrid cols={2} gap="md">
          <ChartCard
            title="起因物 TOP15"

            height={360}
          >
            <BarChart data={causeTop} layout="vertical" margin={{ left: 24 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis
                type="category"
                dataKey="name"
                width={120}
                tick={{ fontSize: 10 }}
              />
              <Tooltip formatter={(v) => formatNumber(Number(v))} />
              <Bar dataKey="count" fill="#14b8a6" />
            </BarChart>
          </ChartCard>

          <ChartCard
            title="時間帯別 分布"

            height={360}
          >
            <BarChart data={occurrenceTime}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v) => formatNumber(Number(v))} />
              <Bar dataKey="count" fill="#ec4899" />
            </BarChart>
          </ChartCard>

          {ageDistribution.length > 0 && (
            <ChartCard
              title="年齢別 分布"

              height={300}
            >
              <BarChart data={ageDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => formatNumber(Number(v))} />
                <Bar dataKey="count" fill="#0891b2" />
              </BarChart>
            </ChartCard>
          )}

          {severityBreakdown.length > 0 && (
            <ChartCard
              title="重傷度 内訳"

              height={300}
            >
              <PieChart>
                <Pie
                  data={severityBreakdown}
                  dataKey="count"
                  nameKey="name"
                  outerRadius={92}
                  label={(entry: { name?: string; count?: number }) =>
                    entry.name && entry.count
                      ? `${entry.name}: ${entry.count}`
                      : ""
                  }
                >
                  {severityBreakdown.map((_, idx) => (
                    <Cell key={idx} fill={PALETTE[idx % PALETTE.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => formatNumber(Number(v))} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ChartCard>
          )}
        </CardGrid>
      )}
    </Section>
  );
}

function CrossHeatmap({
  matrix,
}: {
  matrix: { industries: string[]; types: string[]; matrix: number[][] };
}) {
  const max = matrix.matrix.reduce((m, row) => Math.max(m, ...row), 0);
  const intensity = (v: number): string => {
    if (max === 0) return "#f8fafc";
    const ratio = v / max;
    // Tailwind rose scale interpolation
    const hue = Math.round(15 + ratio * 5);
    const sat = Math.round(85 + ratio * 5);
    const light = Math.round(98 - ratio * 50);
    return `hsl(${hue}, ${sat}%, ${light}%)`;
  };
  return (
    <div
      className="mt-3 overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
      role="region"
      aria-label="業種と事故型のクロス集計表。横方向にスクロールできます"
      tabIndex={0}
    >
      <table className="min-w-full border-separate border-spacing-0 text-[11px]">
        <thead>
          <tr>
            <th className="sticky left-0 z-10 bg-white px-2 py-1 text-left text-slate-500" />
            {matrix.types.map((t) => (
              <th
                key={t}
                scope="col"
                className="whitespace-nowrap px-2 py-1 text-center font-semibold text-slate-700"
              >
                {t}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {matrix.industries.map((ind, i) => (
            <tr key={ind}>
              <th
                scope="row"
                className="sticky left-0 z-10 whitespace-nowrap bg-white px-2 py-1 text-left font-semibold text-slate-700"
              >
                {ind}
              </th>
              {matrix.types.map((_, j) => {
                const v = matrix.matrix[i][j];
                return (
                  <td
                    key={j}
                    className="px-2 py-1 text-center tabular-nums"
                    style={{
                      backgroundColor: intensity(v),
                      color: v / max > 0.55 ? "#fff" : "#0f172a",
                    }}
                  >
                    {v === 0 ? "·" : formatNumber(v)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
