import Link from "next/link";
import { articleFatalAccidentStats } from "@/data/article-fatal-accident-map";
import { getArticleFatalAccidents, type AccidentFocus } from "@/lib/accidents/article-fatal-accidents";

type ComparisonRow = Awaited<ReturnType<typeof getArticleFatalAccidents>>[number];

const linkStyle = "font-bold text-emerald-800 underline underline-offset-4 hover:text-emerald-950";

function Comparison({ row, focus }: { row: ComparisonRow; focus?: AccidentFocus }) {
  const source = row.recordSource;
  const lawTitle = `安衛則 ${row.location}`;
  const recordTitle = `${source.year}年の死亡災害（ID ${source.officialId}）`;
  return (
    <div className="border-t border-slate-200 p-4">
      <h4 className="mb-3 font-bold text-slate-900">{row.scene}</h4>
      <div className="grid gap-4 text-sm leading-6 md:grid-cols-2">
        <div className="border-l-4 border-emerald-500 pl-3">
          {focus?.by === "article" ? (
            <strong>{lawTitle}</strong>
          ) : (
            <Link href={row.lawPath} prefetch={false} className={linkStyle}>
              {lawTitle}
            </Link>
          )}
          <blockquote className="my-1 text-slate-800" cite={row.lawSource.url}>
            「{row.quote}」
          </blockquote>
          <a className="text-xs text-slate-600 underline" href={row.egovUrl}>
            e-Govで条文を確認
          </a>
        </div>
        <div className="border-l-4 border-sky-500 pl-3">
          {focus?.by === "record" ? (
            <strong>{recordTitle}</strong>
          ) : (
            <Link href={row.recordPath} prefetch={false} className={linkStyle}>
              {recordTitle}
            </Link>
          )}
          <blockquote className="my-1 text-slate-800" cite={source.url}>
            「{row.recordQuote}」
          </blockquote>
          <p className="text-xs leading-5 text-slate-600">
            <a className="underline" href={source.url}>
              厚労省の原表（Excel）
            </a>{" "}
            シート1・{source.row}行目 ／ 原表照合{" "}
            <time dateTime={source.verifiedOn}>{source.verifiedOn}</time>
          </p>
        </div>
      </div>
      {row.comparisonNote && (
        <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm leading-6 text-slate-700">
          {row.comparisonNote}
        </p>
      )}
    </div>
  );
}

export async function ArticleComparison({ focus }: { focus?: AccidentFocus }) {
  const rows = await getArticleFatalAccidents(focus);
  if (!rows.length) return null;
  const groups = Map.groupBy(rows, (row) => row.type);
  const source = rows[0].lawSource;
  const stats = articleFatalAccidentStats(rows);
  return (
    <section
      id="accident-provisions"
      className="my-8 scroll-mt-24"
      aria-labelledby="accident-provisions-title"
    >
      <h2 id="accident-provisions-title" className="text-lg font-bold text-slate-900">
        事故の型から見る安衛則と死亡災害事例
      </h2>
      {!focus && (
        <p className="mt-1 text-sm font-bold text-emerald-800">
          掲載範囲　{stats.types}分類・安衛則{stats.articles}条分・死亡災害{stats.records}事例
        </p>
      )}
      <p className="mt-2 text-sm leading-6 text-slate-700">
        厚生労働省の死亡災害データベースから、条文にある作業や危険と共通点のある事例を当サイトが選びました。
        抜粋を読み比べ、対象となる場所や機械、ただし書を原文で確認してください。
        発生当時の法令の適用や違反の有無を示すものではありません。
      </p>
      <p className="mb-3 mt-1 text-xs leading-5 text-slate-600">
        {source.officialName} ／{" "}
        <a className="underline" href={source.url}>
          e-Gov法令API（JSON）
        </a>{" "}
        取得・本文照合 <time dateTime={source.retrievedAt}>{source.retrievedAt}</time>
      </p>
      <div className="space-y-2">
        {[...groups].map(([type, matches]) => (
          <details
            key={type.slug}
            open={!!focus || type === rows[0].type}
            className="rounded-xl border border-slate-200 bg-white"
          >
            <summary className="cursor-pointer rounded-xl px-4 py-3 hover:bg-emerald-50">
              <h3 className="inline font-bold text-slate-900">{type.label}</h3>
              <span className="ml-3 text-xs leading-5 text-slate-600">
                {matches.map((row) => row.articleNum).join("・")}
              </span>
            </summary>
            {matches.map((row) => (
              <Comparison key={row.recordId} row={row} focus={focus} />
            ))}
          </details>
        ))}
      </div>
      {focus && (
        <Link
          href="/fatal-accidents#accident-provisions"
          className={`mt-3 inline-block text-sm ${linkStyle}`}
        >
          ほかの事故の型と条文も見る
        </Link>
      )}
    </section>
  );
}
