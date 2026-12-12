import type { Metadata } from "next";
import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";
import data from "@/data/aggregates-mhlw/verified-deaths.json";
import { workplaceSizeLabel } from "@/lib/accidents-analytics/buckets";
import { withoutEmergencyNumberSentences } from "@/lib/accident-news/public-record-display";
import { fatalRecordSource, getVerifiedFatalRecord } from "@/lib/seo/fatal-records";
import { withSiteAlternates, withSiteOpenGraph } from "@/lib/seo-metadata";
import { analysisPaths, FatalAnalysisNav, groupUrl, labels, type AnalysisAxis } from "./analysis-nav";
import { Distribution, format, heading, NationalTable, panel, YearTable, type Profile } from "./analysis-tables";

const period = `${data.years[0].label}〜${data.years.at(-1)!.label}`;
export type AnalysisProps = { searchParams: Promise<{ group?: string | string[] }> };

export function analysisMetadata(axis: AnalysisAxis): Metadata {
  const title = `死亡災害の${labels[axis]}別分析｜${period}の照合済み事例`;
  const description = `厚生労働省の個票と照合した${format(data.total)}件を${labels[axis]}別に集計。${axis === "industry" ? "各業種で多い事故の型" : "同じ事故の型が記録された業種"}と起因物の組み合わせ、年・月・時間帯・事業場規模の内訳から実際の事例をたどれます。`;
  return { title, description, alternates: withSiteAlternates(analysisPaths[axis]),
    openGraph: withSiteOpenGraph(analysisPaths[axis], { title, description }) };
}

function CrossTable({ rows, other }: { rows: Profile["combinations"]; other: AnalysisAxis }) {
  return (
    <table className="w-full table-fixed text-left text-sm">
      <caption className="sr-only">{labels[other]}と起因物の組み合わせ別件数と事例</caption>
      <thead className="text-xs text-slate-600">
        <tr><th scope="col" className="w-[32%]">{labels[other]}</th><th scope="col">起因物（大分類）</th>
          <th scope="col" className="w-10 text-right">件数</th><th scope="col" className="w-14 text-right">個票</th></tr>
      </thead>
      <tbody>{rows.map((row) => (
        <tr key={row.exampleId} className="border-t border-slate-100">
          <th scope="row" className="py-2 pr-2 font-medium">{row.label}</th>
          <td className="py-2">{row.cause}</td>
          <td className="text-right font-bold tabular-nums">{format(row.count)}</td>
          <td className="text-right">
            <Link prefetch={false} className="inline-flex min-h-11 items-center text-teal-800 underline"
              aria-label={`${row.label}・${row.cause}の事例を読む`} href={`/fatal-accidents/${row.exampleId}`}>事例</Link>
          </td>
        </tr>
      ))}</tbody>
    </table>
  );
}

function CrossAnalysis({ profile, axis }: { profile: Profile; axis: AnalysisAxis }) {
  const other = axis === "industry" ? "type" : "industry";
  const top = profile.breakdown[0];
  const inverse = data[other].find((row) => row.label === top.label)!;
  const reverse = inverse.breakdown.find((row) => row.label === profile.label)!;
  const first = profile.combinations[0];
  const next = profile.combinations.find((row) => row.label !== first.label);
  const example = getVerifiedFatalRecord(first.exampleId);
  if (!example) throw new Error("事例の照合結果が変わりました。統計を再生成してください");
  const source = fatalRecordSource(example);
  // 個票の見出し用の編集要約は引用に使わない。
  const text = withoutEmergencyNumberSentences(example.description);
  const visibleRows = 5;
  return (
    <section id="detail" className="min-w-0 scroll-mt-24 space-y-4">
      <div className="rounded-2xl bg-teal-950 p-5 text-white sm:p-6">
        <p className="text-sm font-bold text-teal-200">{labels[axis]}別の内訳　{period}</p>
        <h2 className="mt-1 text-2xl font-black">{profile.label}　{format(profile.count)}件</h2>
        <p className="mt-3 leading-7">
          {profile.label}のうち「{top.label}」は{format(top.count)}件（{top.share.toFixed(1)}%）です。
          一方、{top.label}の全{format(inverse.count)}件を分母にすると、{profile.label}は{reverse.share.toFixed(1)}%を占めます。
        </p>
        <Link className="mt-3 inline-block font-bold text-teal-100 underline underline-offset-4"
          href={groupUrl(other, top.label)}>{top.label}を{labels[other]}別のページで見る →</Link>
      </div>
      <div className={panel}>
        <h3 className={heading}>{profile.label}で記録された{labels[other]}と起因物</h3>
        <p className="my-3 text-sm leading-6">「{first.label}」と「{first.cause}」の組み合わせは{format(first.count)}件です。
          {next && <>同じ{profile.label}で{labels[other]}を「{next.label}」に変えると、起因物で最多の「{next.cause}」は{format(next.count)}件です。</>}
        </p>
        <p className="mb-3 text-sm leading-6">
          起因物とは、災害のもとになった機械や装置などのことです。個々の事故の直接原因を特定するには、発生状況や調査結果も確認してください。
          <a className="text-teal-800 underline" href={data.causeDefinition.url}>厚生労働省「起因物」</a>
          （確認日 {data.causeDefinition.verifiedOn}）
        </p>
        <CrossTable rows={profile.combinations.slice(0, visibleRows)} other={other} />
        {profile.combinations.length > visibleRows && (
          <details className="mt-2">
            <summary className="cursor-pointer rounded-lg bg-slate-100 p-3 text-sm font-bold">ほかの組み合わせも見る</summary>
            <CrossTable rows={profile.combinations.slice(visibleRows)} other={other} />
          </details>
        )}
        <div className="mt-4 rounded-xl border-l-4 border-teal-600 bg-teal-50 p-4">
          <h4 className="font-bold text-teal-950">表の先頭の事例から発生状況を読む</h4>
          <blockquote cite={source.archiveUrl} className="my-2 text-sm leading-7">{text.slice(0, 95)}{text.length > 95 && "…"}</blockquote>
          <p className="text-xs leading-5 text-slate-600">
            <a href={source.archiveUrl} className="underline">厚生労働省 死亡災害DB {example.year}年（保存版Excel）</a>
            ・ID {source.officialId}・{source.row}行目より抜粋（確認日 {source.verifiedOn}）
          </p>
          <Link className="mt-2 inline-block text-sm font-bold text-teal-800 underline" href={`/fatal-accidents/${example.id}`}>事例の詳細と原典を確認する →</Link>
        </div>
      </div>
    </section>
  );
}

function Method({ axis }: { axis: AnalysisAxis }) {
  return (
    <section id="sources" className={panel}>
      <h2 className={heading}>集計方法と読み方</h2>
      <div className="mt-3 space-y-3 text-sm leading-6">
        <p>厚生労働省「職場のあんぜんサイト」死亡災害データベースを当サイトで再集計しました。原典の行と照合済みで、照合後に内容の変更がなく、業種と事故の型があり、発生状況が{data.minimumLength}文字以上の公開個票をIDごとに数えました。</p>
        <p>記述の短い事例や照合できなかった事例が含まれず、年や分類で偏りが生じます。同じ災害に複数の個票があっても統合していません。労働者数や作業時間を分母にした発生率や危険度の比較には使えません。</p>
        <p>業種と起因物は大分類、事故の型は読点などの表記を統一しました。規模は桁区切りの違いをまとめ、人数帯の形でない値は意味を補わず原表記を残しました。月・時間帯は対象年を通算しています。</p>
        <p>構成比の分母は一覧では照合済み全体、内訳では選択中の{labels[axis]}の件数です。端数は丸めています。棒の長さは表ごとの最大件数を基準にしています。組み合わせは該当があるものを表示し、事例は各組のID順で{axis === "industry" ? "最後" : "最初"}の個票を選びました。</p>
        <p>国立国会図書館のWARPに保存された厚生労働省のExcelと個票を照合しました（確認日 {data.verifiedOn}）。</p>
        <ul className="space-y-2">{data.files.map((file) => (
          <li key={file.year} className="flex flex-wrap gap-x-4 text-teal-800">
            <a className="font-semibold underline" href={file.url}>{file.year}年（Excel）</a>
            <a className="underline" href={file.archiveUrl}>{file.year}年の保存版（Excel）</a>
          </li>
        ))}</ul>
      </div>
    </section>
  );
}

export function VerifiedAnalysis({ axis, group }: { axis: AnalysisAxis; group?: string | string[] }) {
  const profiles = data[axis];
  const profile = profiles.find((row) => row.label === group) ?? profiles[0];
  const other = axis === "industry" ? "type" : "industry";
  return (
    <PageContainer className="space-y-5 text-slate-900">
      <header>
        <Link className="text-sm text-teal-800 underline" href="/fatal-accidents">死亡事故データベース</Link>
        <h1 className="mt-2 text-2xl font-black sm:text-3xl">死亡災害の{labels[axis]}別分析</h1>
        <FatalAnalysisNav current={axis} />
        <p className="text-sm leading-6">{period}の照合済み個票 <strong>{format(data.total)}件</strong> を集計しています。
          全国の死亡者数は別表に掲載しています。<a className="underline" href="#sources">集計方法と出典</a></p>
        <nav aria-label="集計表への移動" className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm font-bold text-teal-800 underline">
          <a href="#groups">{labels[axis]}を選ぶ</a><a href="#distribution">年・月・時間帯・規模</a><a href="#official">全国の確定値</a>
        </nav>
      </header>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div id="groups" className={`${panel} order-last scroll-mt-24 lg:order-first`}>
          <h2 className="mb-3 text-lg font-bold">{labels[axis]}を選んで内訳を見る</h2>
          <Distribution title={`照合済み全体（${format(data.total)}件）`} rows={profiles} axis={axis} selected={profile.label} />
        </div>
        <CrossAnalysis axis={axis} profile={profile} />
      </div>
      <section id="distribution" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl font-bold">{profile.label}の内訳（{format(profile.count)}件）</h2>
        <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
          <YearTable profile={profile} />
          <div className={panel}><Distribution title="発生月" rows={profile.months} /></div>
          <div className={panel}><Distribution title="発生時間帯（時）" rows={profile.times} /></div>
          <div className={panel}><Distribution title="事業場規模" rows={profile.sizes.map((row) => ({
            ...row, label: workplaceSizeLabel(row.label),
          }))} /></div>
          <div className={`${panel} xl:col-span-2`}><Distribution title={`${labels[other]}別の件数`} rows={profile.breakdown} axis={other} /></div>
        </div>
      </section>
      <div id="official" className="grid scroll-mt-24 items-start gap-4 lg:grid-cols-2">
        <NationalTable axis={axis} /><Method axis={axis} />
      </div>
      <FatalAnalysisNav current={axis} />
    </PageContainer>
  );
}
