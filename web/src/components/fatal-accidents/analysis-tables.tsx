import Link from "next/link";
import data from "@/data/aggregates-mhlw/verified-deaths.json";
import { groupUrl, labels, type AnalysisAxis } from "./analysis-nav";

export type Profile = typeof data.industry[number];
export const panel = "min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5";
export const heading = "text-lg font-bold text-slate-950";
export const format = (value: number) => value.toLocaleString("ja-JP");
export function Distribution({ title, rows, axis, selected }: {
  title: string;
  rows: Profile["years"];
  axis?: AnalysisAxis;
  selected?: string;
}) {
  const max = Math.max(...rows.map((r) => r.count));
  return (
    <table className="w-full text-right text-sm tabular-nums">
      <caption className="mb-2 text-left text-base font-bold">{title}</caption>
      <thead className="text-xs text-slate-600">
        <tr><th scope="col" className="text-left">{axis ? labels[axis] : "区分"}</th>
          <th scope="col" colSpan={2}>件数</th><th scope="col">構成比</th></tr>
      </thead>
      <tbody>{rows.map(({ label, count, share }) => (
        <tr key={label} className={selected === label ? "bg-teal-50" : "border-t border-slate-100"}>
          <th scope="row" className="py-1 text-left font-medium">
            {axis ? <Link href={groupUrl(axis, label)} prefetch={false}
              aria-current={selected === label ? "true" : undefined}
              className="inline-flex min-h-10 items-center font-semibold text-teal-800 underline underline-offset-4">{label}</Link> : label}
          </th>
          <td className="w-1/4 px-2">
            <svg aria-hidden="true" viewBox="0 0 100 10" preserveAspectRatio="none" className="h-2.5 w-full rounded-sm bg-slate-100">
              <rect width={max ? 100 * count / max : 0} height="10" fill="#0f766e" />
            </svg>
          </td>
          <td className="w-10 py-1.5 font-bold">{format(count)}</td>
          <td className="w-16 text-slate-600">{share.toFixed(1)}%</td>
        </tr>
      ))}</tbody>
    </table>
  );
}

export function YearTable({ profile }: { profile: Profile }) {
  return (
    <div className={panel}>
      <h3 className={heading}>年別の推移</h3>
      <table className="mt-3 w-full text-right text-sm tabular-nums">
        <caption className="sr-only">発生年別の照合済み個票と全国の死亡者数</caption>
        <thead><tr className="text-xs text-slate-600">
          <th scope="col" className="text-left">発生年</th>
          <th scope="col" className="w-1/4">{profile.label}<br />（件）</th>
          <th scope="col">照合済み<br />全体（件）</th>
          <th scope="col" className="border-l border-slate-200">全国確定値<br />（人）</th>
        </tr></thead>
        <tbody>{profile.years.map(({ label, count }, index) => (
          <tr key={label} className="border-t border-slate-100">
            <th scope="row" className="py-2 text-left font-medium">{label}</th>
            <td className="font-bold text-teal-800">{format(count)}</td>
            <td className="pr-2">{format(data.years[index].count)}</td>
            <td className="border-l border-slate-200 bg-slate-50">{data.official.find((r) => r.axis === "annual" && r.year + "年" === label)?.people ?? "―"}</td>
          </tr>
        ))}</tbody>
      </table>
      <p className="mt-3 text-sm leading-6 text-slate-600">照合できた範囲は年によって異なります。個票の増減から全国の増減は判断できません。全国欄は死亡災害報告に基づく別集計です。</p>
    </div>
  );
}

export function NationalTable({ axis }: { axis: AnalysisAxis }) {
  const rows = data.official.filter((r) => r.axis === axis);
  const years = [...new Set(rows.map((r) => r.year))];
  const annual = data.official.find((r) => r.axis === "annual")!;
  return (
    <section className={panel}>
      <h2 className={heading}>全国の死亡者数を確定値で確認する</h2>
      <p className="my-3 text-sm leading-6">厚生労働省の公表区分のまま示します。{data.source.note}
        個票とは集計範囲や分類が異なるため、照合済み件数との比率は計算していません。</p>
      <table className="w-full text-right text-sm tabular-nums">
        <caption className="sr-only">全国の{labels[axis]}別死亡者数</caption>
        <thead><tr><th scope="col" className="text-left">{labels[axis]}</th>
          {years.map((year) => <th key={year} scope="col">{year}年（人）</th>)}</tr></thead>
        <tbody>{[...new Set(rows.map((r) => r.label))].map((label) => (
          <tr key={label} className="border-t border-slate-100">
            <th scope="row" className="py-2 text-left font-medium">{label}</th>
            {years.map((year) => <td key={year}>{rows.find((r) => r.year === year && r.label === label)?.people ?? "―"}</td>)}
          </tr>
        ))}</tbody>
      </table>
      <p className="mt-3 text-sm leading-6">
        厚生労働省「{data.source.title}」
        <a className="underline" href={`${data.source.url}#page=${rows[0].page}`}>{labels[axis]}別（PDF p.{rows[0].page}）</a>
        {" ／ "}<a className="underline" href={`${data.source.url}#page=${annual.page}`}>全国推移（p.{annual.page}）</a>
        <br />取得・確認日 {data.source.retrievedOn}
      </p>
    </section>
  );
}
