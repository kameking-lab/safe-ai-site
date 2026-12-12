import {
  additionalSources,
  articleLabel,
  articleSourceUrl,
  noteSources,
  type ArticleNote,
} from "@/data/revamp2/article-notes";

export function ArticleNoteView({
  lawId, artSlug, note,
}: {
  lawId: string;
  artSlug: string;
  note: ArticleNote;
}) {
  const source = noteSources[lawId];
  const label = `${source.name} ${articleLabel(artSlug)}`;
  return (
    <section aria-label={`${label}の解説`} className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 text-sm leading-7 text-slate-800">
      <h2 className="text-base font-bold text-emerald-950">{label}の要点</h2>
      <ul className="list-disc space-y-1 pl-5 marker:text-emerald-700">
        {note.points.map((point) => <li key={point}>{point}</li>)}
      </ul>
      <h3 className="mt-3 font-bold">現場での確認例（想定）</h3>
      {note.examples.map((example) => <p key={example}>{example}</p>)}
      <h3 className="mt-3 font-bold">関連条文</h3>
      {note.related.map((ref) => (
        <p key={`${ref.lawId}/${ref.artSlug}`}>
          <a className="mr-2 text-emerald-800 underline underline-offset-4" href={articleSourceUrl(ref.lawId, ref.artSlug)}>
            {ref.lawId === "322AC0000000049" ? "労働基準法" : noteSources[ref.lawId].name} {articleLabel(ref.artSlug)}（e-Gov）
          </a>
          {ref.note}
        </p>
      ))}
      <footer className="mt-3 border-t border-emerald-200 pt-2 text-xs leading-6 text-slate-700">
        <p>解説の出典確認日 <time dateTime={source.checkedOn}>{source.checkedOn}</time>　適用の判断には最新の原文をご確認ください。</p>
        <div className="flex flex-wrap gap-x-4 text-emerald-800 [&_a]:underline [&_a]:underline-offset-4">
          <a href={articleSourceUrl(lawId, artSlug)}>e-Gov法令検索で{label}を確認</a>
          {additionalSources[`${lawId}/${artSlug}`]?.map(({ label, url }) => (
            <a key={url} href={url}>{label}</a>
          ))}
        </div>
      </footer>
    </section>
  );
}
