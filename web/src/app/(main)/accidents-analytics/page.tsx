import { WorkedExample } from "../_components/worked-example";
import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { FatalAnalysisNav } from "@/components/fatal-accidents/analysis-nav";
import { AnalyticsDashboard } from "./AnalyticsDashboard";
import {
  buildTypeComposition,
  getAnalyticsAggregates,
} from "@/lib/accidents-analytics";
import type { AnalyticsFilters } from "@/lib/accidents-analytics";
import { JsonLd } from "@/components/json-ld";
import { ogImageUrl } from "@/lib/og-url";
import { withSiteOpenGraph, withSiteTwitter } from "@/lib/seo-metadata";
import { OfficialAccidentFlash } from "@/components/accidents/official-accident-flash";

const title = "事故分析ダッシュボード";
const description =
  "厚労省死亡災害DBを、年・月・業種・事故種類・地域・規模・原因など12種類の条件で絞り込む事故分析ダッシュボード。公式統計と収録事例の傾向を区別して表示します。";

export const metadata: Metadata = {
  alternates: { canonical: "/accidents-analytics" },
  title,
  description,
  openGraph: withSiteOpenGraph("/accidents-analytics", {
    title,
    description,
    images: [{ url: ogImageUrl(title, description), width: 1200, height: 630 }],
  }),
  twitter: withSiteTwitter({
    images: [ogImageUrl(title, description)],
  }),
};

type SearchParams = Record<string, string | string[] | undefined>;

function firstParam(value: string | string[] | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}

export default async function AccidentsAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const view = firstParam(params.view) === "flash" ? "flash" : "cases";
  const baseline = getAnalyticsAggregates();
  const requestedSource = firstParam(params.source);
  const source = baseline.meta.filterOptions.sources.includes(
    requestedSource as (typeof baseline.meta.filterOptions.sources)[number],
  )
    ? (requestedSource as (typeof baseline.meta.filterOptions.sources)[number])
    : "official";
  const sourceBaseline =
    source === "official" ? baseline : getAnalyticsAggregates({ source });
  const requestedIndustry = firstParam(params.industry);
  const requestedType = firstParam(params.type);
  const requestedYear = Number.parseInt(firstParam(params.year), 10);
  const requestedMonth = Number.parseInt(firstParam(params.month), 10);
  const options = sourceBaseline.meta.filterOptions;
  const filters: AnalyticsFilters = {
    industry: options.industries.includes(requestedIndustry)
      ? requestedIndustry
      : undefined,
    type: options.types.includes(requestedType) ? requestedType : undefined,
    year: options.years.includes(requestedYear) ? requestedYear : undefined,
    month: options.months.includes(requestedMonth) ? requestedMonth : undefined,
    industryMedium: options.industryMediums.includes(
      firstParam(params.industryMedium),
    )
      ? firstParam(params.industryMedium)
      : undefined,
    cause: options.causes.includes(firstParam(params.cause))
      ? firstParam(params.cause)
      : undefined,
    workplaceSize: options.workplaceSizes.includes(
      firstParam(params.workplaceSize),
    )
      ? firstParam(params.workplaceSize)
      : undefined,
    occurrenceTime: options.occurrenceTimes.includes(
      firstParam(params.occurrenceTime),
    )
      ? firstParam(params.occurrenceTime)
      : undefined,
    prefecture: options.prefectures.includes(firstParam(params.prefecture))
      ? firstParam(params.prefecture)
      : undefined,
    age: options.ages.includes(firstParam(params.age))
      ? firstParam(params.age)
      : undefined,
    severity: options.severities.includes(
      firstParam(params.severity) as (typeof options.severities)[number],
    )
      ? (firstParam(params.severity) as (typeof options.severities)[number])
      : undefined,
    source,
  };
  const aggregates = getAnalyticsAggregates(filters);
  const compositionBaseline = filters.type
    ? getAnalyticsAggregates({ ...filters, type: undefined })
    : aggregates;
  const typeComposition = buildTypeComposition(
    aggregates,
    compositionBaseline,
    filters.type,
  );
  const tabParams = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && !(key === "source" && value === "official")) {
      tabParams.set(key, String(value));
    }
  }
  const casesHref = `/accidents-analytics${tabParams.size ? `?${tabParams}` : ""}`;
  tabParams.set("view", "flash");
  const flashHref = `/accidents-analytics?${tabParams}`;

  // JSON-LD: Dataset describing the analytics dataset.
  const datasetSchema = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "労働災害 統合事故統計データセット",
    description,
    url: "https://www.anzen-ai-portal.jp/accidents-analytics",
    license: "https://creativecommons.org/licenses/by/4.0/",
    keywords: [
      "労働災害",
      "事故統計",
      "死亡災害",
      "業種別",
      "事故種類",
      "厚生労働省",
      "労働安全",
    ],
    creator: {
      "@type": "Organization",
      name: "安全AIポータル",
    },
    temporalCoverage: aggregates.meta.yearsCovered.from > 0
      ? `${aggregates.meta.yearsCovered.from}/${aggregates.meta.yearsCovered.to}`
      : undefined,
    variableMeasured: [
      "年別事故件数",
      "月別事故件数",
      "業種別事故件数",
      "事故種類別件数",
      "都道府県別件数",
      "事業所規模別件数",
      "起因物別件数",
      "時間帯別件数",
      "年齢別件数",
      "重傷度内訳",
    ],
    isBasedOn: [
      {
        "@type": "Dataset",
        name: "厚生労働省 職場のあんぜんサイト 死亡災害DB",
        url: "https://anzeninfo.mhlw.go.jp/anzen_pg/SIB_FND.html",
      },
      {
        "@type": "Dataset",
        name: "厚生労働省 労働者死傷病報告オープンデータ",
        url: "https://anzeninfo.mhlw.go.jp/information/sokuhou.html",
      },
    ],
  };

  return (
    <>
      <JsonLd schema={datasetSchema} />
      <section
        className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8"
        aria-labelledby="analytics-current-title"
      >
        <h1 id="analytics-current-title" className="mt-0.5 text-2xl font-black tracking-tight text-slate-950 dark:text-white sm:text-4xl">事故分析ダッシュボード</h1>
        {view === "cases" && (
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-700 dark:text-slate-300">
            初期表示は死亡災害データベースの収録個票です。「照合済み事例」は事例検索と同じ収録範囲です。
            未照合の事例と想定例はすべての集計から除外しています。
          </p>
        )}
        <nav aria-label="表示する事故データ" className="mt-3 grid grid-cols-2 gap-2 sm:max-w-md">
          <Link
            href={casesHref}
            aria-current={view === "cases" ? "page" : undefined}
            className={`flex min-h-11 items-center justify-center rounded-lg border px-3 text-sm font-black ui-press ${
              view === "cases"
                ? "border-rose-700 bg-rose-700 text-white"
                : "border-slate-300 bg-white text-slate-700"
            }`}
          >
            収録事例
          </Link>
          <Link
            href={flashHref}
            aria-current={view === "flash" ? "page" : undefined}
            className={`flex min-h-11 items-center justify-center rounded-lg border px-3 text-sm font-black ui-press ${
              view === "flash"
                ? "border-rose-700 bg-rose-700 text-white"
                : "border-slate-300 bg-white text-slate-700"
            }`}
          >
            全国速報
          </Link>
        </nav>
        <FatalAnalysisNav />
      </section>
      {view === "flash" ? (
        <section className="mx-auto max-w-7xl px-4 pb-6 pt-3 sm:px-6 lg:px-8">
          <OfficialAccidentFlash />
        </section>
      ) : (
        <Suspense
          fallback={
            <div className="mx-auto max-w-7xl space-y-3 px-4 py-4">
              <div className="ui-skel h-52 rounded-lg" />
            </div>
          }
        >
          <AnalyticsDashboard
            aggregates={aggregates}
            typeComposition={typeComposition}
          />
        </Suspense>
      )}
      <WorkedExample
        title="件数の差を職場の点検に生かす"
        example="転倒の件数を比べるなら、集計期間、業種、対象となる災害の範囲をそろえます。次に「通路が濡れる工程はあるか」「荷物で足元が見えない区間はどこか」と、職場で確かめられる問いに変えます。"
        question="件数の多い業種ほど一人あたりの危険が大きい？"
        answer="働く人数や作業時間が違うため、件数だけでは比較できません。速報と確定値の区別も確認し、集計条件が異なる数字を増減として扱わないようにします。"
      />
    </>
  );
}
