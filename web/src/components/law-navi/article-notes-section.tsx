import "server-only";
import Link from "next/link";
import { publicArticleNote } from "@/data/revamp2/reviewed-article-notes";
import gondola from "@/data/revamp2/article-notes/347M50002000035.json";
import solvents from "@/data/revamp2/article-notes/347M50002000036.json";
import lead from "@/data/revamp2/article-notes/347M50002000037.json";
import chemicals from "@/data/revamp2/article-notes/347M50002000039.json";
import { egovUrlForEntry, resolveLawNaviEntry, type LawNaviEntry } from "@/lib/law-navi/permalink";

type ArticleNote = {
  points: string[];
  examples: string[];
  related: { lawId: string; artSlug: string; note: string }[];
};

const notes: Record<string, Record<string, ArticleNote>> = {
  "347M50002000035": gondola,
  "347M50002000036": solvents,
  "347M50002000037": lead,
  "347M50002000039": chemicals,
};

const filing = { label: "労働安全衛生法第88条", url: "https://laws.e-gov.go.jp/law/347AC0000000057#Mp-At_88" };
const medicalOpinion = { label: "労働安全衛生法第66条の4", url: "https://laws.e-gov.go.jp/law/347AC0000000057#Mp-At_66_4" };
const additionalSources: Record<string, { label: string; url: string }> = {
  "347M50002000035/10": filing,
  "347M50002000035/28": filing,
  "347M50002000035/33": {
    label: "ゴンドラ安全規則の施行について（第三十三条関係）",
    url: "https://www.mhlw.go.jp/web/t_doc?dataId=00tb2129&dataType=1&pageNo=1",
  },
  "347M50002000036/30-2": medicalOpinion,
  "347M50002000037/54-2": medicalOpinion,
  "347M50002000039/40-2": medicalOpinion,
};

// 解説は法令IDと条番号で照合する。既存URLでは多段の枝番が短縮される場合がある。
function matchesArticle(entry: LawNaviEntry) {
  const [number, ...branches] = entry.artSlug.split("-");
  return entry.article.articleNum === [`第${number}条`, ...branches].join("の");
}

export function ArticleNotesSection({ entry }: { entry: LawNaviEntry }) {
  const { egovLawId, artSlug, article } = entry;
  const draft = notes[egovLawId]?.[artSlug];
  if (!draft || !matchesArticle(entry)) return null;
  const note = publicArticleNote(egovLawId, artSlug, draft);
  const hasExplanation = note.points.length > 0;

  const extra = additionalSources[`${egovLawId}/${artSlug}`];
  return (
    <section aria-label="条文の要点と現場例" className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-5 text-sm leading-7 text-slate-800">
      <h2 className="text-base font-bold text-emerald-950">{article.articleNum}の要点{!hasExplanation && "を確認する"}</h2>
      {hasExplanation && <ul className="mt-2 list-disc space-y-1 pl-5 marker:text-emerald-700">
        {note.points.map((point) => <li key={point}>{point}</li>)}
      </ul>}
      <h3 className="mt-4 font-bold">現場での確認例（想定）</h3>
      {hasExplanation ? note.examples.map((example) => <p key={example}>{example}</p>) : (
        <p>手順書の「{article.articleTitle || article.articleNum}」に関係する箇所と原文を照らし合わせ、対象となる作業や設備、例外の有無を確認します。</p>
      )}
      {note.related.map((ref) => {
        const target = resolveLawNaviEntry(ref.lawId, ref.artSlug);
        if (!target || !matchesArticle(target)) return null;
        return (
          <p key={target.path} className="mt-3">
            <Link className="mr-2 inline-flex min-h-11 items-center font-semibold text-emerald-800 underline underline-offset-4" href={target.path}>
              関連条文　{target.article.lawShort}{target.article.articleNum}
            </Link>
            {ref.note}
          </p>
        );
      })}
      <div className="mt-3 border-t border-emerald-200 pt-3 text-xs leading-5 text-slate-600">
        <p>{hasExplanation ? "解説の出典" : "条番号の"}確認日　<time dateTime="2026-12-12">2026年12月12日</time>。適用条件や最新の条文は原典で確認してください。</p>
        <div className="flex flex-wrap gap-x-4">
          <a className="inline-flex min-h-11 items-center text-blue-800 underline" href={egovUrlForEntry(entry)}>
            {article.law}（e-Gov）
          </a>
          {extra && <a className="inline-flex min-h-11 items-center text-blue-800 underline" href={extra.url}>{extra.label}</a>}
        </div>
      </div>
    </section>
  );
}
