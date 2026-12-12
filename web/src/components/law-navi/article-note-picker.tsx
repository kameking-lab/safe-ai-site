"use client";

import { useState } from "react";
import { publicArticleNote } from "@/data/revamp2/reviewed-article-notes";
import { articleNumber, allNoteLaws, type ArticleNotes } from "@/lib/law-navi/article-notes";
import { ArticleNoteView } from "./article-note";

export function ArticleNotePicker() {
  const [lawId, setLawId] = useState("");
  const [notes, setNotes] = useState<ArticleNotes>();
  const [slug, setSlug] = useState("");
  const [failed, setFailed] = useState(false);
  const loading = !!lawId && !notes && !failed;

  async function selectLaw(id: string) {
    setLawId(id);
    setSlug("");
    setNotes(undefined);
    setFailed(false);
    if (!id) return;
    try {
      const law = allNoteLaws.find((item) => item.id === id);
      if (law) setNotes((await law.load()).default);
    } catch {
      setFailed(true);
    }
  }

  return (
    <section aria-label="条文の要点と現場例" className="my-6 space-y-3">
      <h2 className="text-lg font-bold text-slate-900">条文と関連条文を調べる</h2>
      <p className="text-sm text-slate-700">法令と条番号を選ぶと、e-Govの原文を開けます。解説を確認した条には要点と現場例も表示します。</p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_2fr]">
        <select
          aria-label="解説を読む法令"
          className="min-h-11 min-w-0 rounded-lg border border-slate-300 bg-white px-3 text-sm"
          value={lawId}
          disabled={loading}
          onChange={(event) => selectLaw(event.target.value)}
        >
          <option value="">法令を選ぶ</option>
          {allNoteLaws.map(({ id, title }) => (
            <option key={id} value={id}>{title}</option>
          ))}
        </select>
        <select
          aria-label="解説を読む条文"
          className="min-h-11 min-w-0 truncate rounded-lg border border-slate-300 bg-white px-3 text-sm"
          value={slug}
          disabled={!notes}
          onChange={(event) => setSlug(event.target.value)}
        >
          <option value="">{loading ? "読み込み中…" : "条文を選ぶ"}</option>
          {notes && Object.keys(notes).sort((a, b) => a.localeCompare(b, "ja", { numeric: true })).map((key) => {
            const first = publicArticleNote(lawId, key, notes[key]).points[0];
            return <option key={key} value={key}>{articleNumber(key)}　{first ? `${first.slice(0, 12)}…` : "原文と関連条文"}</option>;
          })}
        </select>
      </div>
      {failed && (
        <p role="alert">解説を読み込めませんでした。<button className="underline" onClick={() => selectLaw(lawId)}>再試行</button></p>
      )}
      {notes && slug && <ArticleNoteView lawId={lawId} slug={slug} note={notes[slug]} />}
    </section>
  );
}
