import {
  articleSource, noteSources, NOTES_CHECKED_ON, type ArticleNote,
} from "@/lib/law-navi/article-notes";
import { publicArticleNote } from "@/data/revamp2/reviewed-article-notes";

export function ArticleNoteView({ lawId, slug, note }: {
  lawId: string;
  slug: string;
  note: ArticleNote;
}) {
  const sources = noteSources(lawId, slug);
  const { points, examples, related } = publicArticleNote(lawId, slug, note);
  const hasExplanation = points.length > 0;
  const linkStyle = "font-semibold text-emerald-800 underline underline-offset-4";
  return (
    <section aria-label={`${sources[0].title}の${hasExplanation ? "解説" : "原文と関連条文"}`} className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 text-sm leading-6 text-slate-800">
      {hasExplanation ? (
        <>
          <h2 className="text-base font-bold">{sources[0].title}の要点</h2>
          <ul className="list-disc space-y-1 pl-5">
            {points.map((point) => <li key={point}>{point}</li>)}
          </ul>
          <div>
            <h3 className="font-bold">現場での確認例（想定）</h3>
            {examples.map((example) => <p key={example}>{example}</p>)}
          </div>
        </>
      ) : (
        <h2 className="text-base font-bold">
          <a className={linkStyle} href={sources[0].url}>{sources[0].title}の原文を読む（e-Gov）</a>
        </h2>
      )}
      <div>
        <h3 className="font-bold">関連条文（e-Gov）</h3>
        {related.map(({ lawId: id, artSlug, note: reason }) => {
          const source = articleSource(id, artSlug);
          return (
            <p key={source.url}>
              <a href={source.url} className={linkStyle}>{source.title}</a> {reason}
            </p>
          );
        })}
      </div>
      <footer className="border-t border-emerald-200 pt-2 text-xs leading-6">
        <p>{hasExplanation ? "解説" : "条番号"}の確認日 <time dateTime={NOTES_CHECKED_ON}>{NOTES_CHECKED_ON}</time>。適用条件と最新の条文は出典で確認してください。</p>
        {hasExplanation && <div className="flex flex-wrap items-center gap-x-3">
          出典
          {sources.map(({ title, url }) => (
            <a key={url} href={url} className={linkStyle}>{title}</a>
          ))}
        </div>}
      </footer>
    </section>
  );
}
