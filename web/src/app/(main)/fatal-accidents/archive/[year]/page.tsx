import { WorkedExample } from "../../../_components/worked-example";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageContainer } from "@/components/layout/page-container";
import { JsonLd, breadcrumbSchema } from "@/components/json-ld";
import { SITE_URL, withSiteAlternates, withSiteOpenGraph } from "@/lib/seo-metadata";
import {
  FATAL_ARCHIVE_UPDATED_ON,
  VERIFIED_FATAL_RECORDS,
  VERIFIED_FATAL_RECORD_YEARS as years,
  fatalRecordSource,
  fatalRecordTitle,
} from "@/lib/seo/fatal-records";

// 2026-12-12 の検品で原表の該当行まで再照合できた年だけ集計を掲載する。
const reviewedBreakdownYears = new Set(["2019", "2020", "2021", "2022"]);

export const dynamic = "force-static";
export const dynamicParams = false;
export function generateStaticParams() { return years.map((year) => ({ year: String(year) })); }
type Props = { params: Promise<{ year: string }> };
function recordsFor(year: string) { const records = VERIFIED_FATAL_RECORDS.filter((record) => String(record.year) === year); if (!records.length) notFound(); return records; }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { year } = await params;
  const records = recordsFor(year);
  const title = `${year}年の死亡災害事例一覧｜掲載${records.length}件`;
  const path = `/fatal-accidents/archive/${year}`;
  const description = `${year}年の死亡災害のうち、このサイトに掲載している${records.length}件の詳細一覧。各事例から発生状況、業種、事故型、原典の行番号を確認できます。`;
  return { title, description, alternates: withSiteAlternates(path), openGraph: withSiteOpenGraph(path, { title, description }) };
}
export default async function FatalArchivePage({ params }: Props) {
  const { year } = await params;
  const records = recordsFor(year);
  const source = fatalRecordSource(records[0]);
  const byType = new Map<string, number>();
  if (reviewedBreakdownYears.has(year)) {
    for (const { type } of records) {
      const label = type || "分類不明";
      byType.set(label, (byType.get(label) ?? 0) + 1);
    }
  }
  const title = `${year}年の死亡災害事例一覧`;
  const url = `${SITE_URL}/fatal-accidents/archive/${year}`;
  return <PageContainer width="wide">
    <JsonLd schema={[
      breadcrumbSchema([{ name: "ホーム", url: SITE_URL }, { name: "死亡事故データベース", url: `${SITE_URL}/fatal-accidents` }, { name: title, url }]),
      { "@context": "https://schema.org", "@type": "CollectionPage", name: title, url, dateModified: FATAL_ARCHIVE_UPDATED_ON, mainEntity: { "@type": "ItemList", numberOfItems: records.length, itemListElement: records.map((record, index) => ({ "@type": "ListItem", position: index + 1, name: fatalRecordTitle(record), url: `${SITE_URL}/fatal-accidents/${record.id}` })) } },
    ]} />
    <nav className="py-4 text-sm"><Link href="/fatal-accidents" className="underline">死亡事故データベース</Link></nav>
    <header>
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-3 text-sm text-slate-600">
        掲載 {records.length}件 · ページ更新 <time dateTime={FATAL_ARCHIVE_UPDATED_ON}>{FATAL_ARCHIVE_UPDATED_ON}</time>
      </p>
      <p className="mt-2 text-sm">
        出典　<a className="underline" href={source.url}>厚生労働省「死亡災害データベース」{year}年（Excel）</a>
        （データの照合記録日 <time dateTime={source.verifiedOn}>{source.verifiedOn}</time>）
      </p>
      <p className="mt-2 text-sm"><a className="underline" href={source.archiveUrl}>厚生労働省 死亡災害データベース {year}年（国立国会図書館WARP保存版・Excel）</a></p>
    </header>
    <nav aria-label="発生年別の事例" className="my-5 flex flex-wrap gap-5 text-sm underline">{years.map((value) => <Link key={value} href={`/fatal-accidents/archive/${value}`} aria-current={String(value) === year ? "page" : undefined}>{value}年</Link>)}</nav>
    {byType.size > 0 && (
      <section className="my-5">
        <h2 className="text-lg font-bold">{year}年の掲載事例に多い事故の型</h2>
        <p className="mt-1 text-sm leading-6">
          このページの掲載分を事故の型別に集計し、件数の多い順に最大3種類を表示しています。全国の発生件数や発生率を示すものではありません。
        </p>
        <dl className="mt-3 flex flex-wrap gap-3">
          {[...byType].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([type, count]) => (
            <div key={type} className="flex items-baseline gap-3 rounded-lg border px-3 py-2">
              <dt className="text-sm">{type}</dt>
              <dd className="font-bold">{count}件</dd>
            </div>
          ))}
        </dl>
      </section>
    )}
    <WorkedExample
      title="発生年を絞って事例を読み比べる"
      example="自分の職場に近い事例を開き、発生状況から「直前の作業」「人の位置」「動いていたもの」を抜き出します。別の業種でも同じ事故の型を探し、共通する場面を朝礼で取り上げます。原文にない原因は推測として分けてください。"
      question="年ごとの掲載件数をそのまま比較できる？"
      answer="掲載件数の差だけで全国の発生傾向を判断せず、統計を使うときは集計対象と期間を確認してください。"
    />
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{records.map((record) => <li key={record.id} className="rounded-xl border bg-white p-4 [content-visibility:auto] [contain-intrinsic-block-size:auto_100px]"><Link prefetch={false} className="text-sm leading-7 underline" href={`/fatal-accidents/${record.id}`}>{fatalRecordTitle(record)}</Link></li>)}</ul>
  </PageContainer>;
}
