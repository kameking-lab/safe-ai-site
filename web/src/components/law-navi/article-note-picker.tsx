"use client";

import { useEffect, useState } from "react";
import { articleNumber, noteLaws, type ArticleNotes } from "@/lib/law-navi/article-notes";
import { ArticleNoteView } from "./article-note";

const selectStyle = "min-h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900";

function ArticlePicker({ law }: { law: (typeof noteLaws)[number] }) {
  const [notes, setNotes] = useState<ArticleNotes | null>(null);
  const [slug, setSlug] = useState("");
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    law.load().then(
      (data) => { if (active) setNotes(data.default); },
      () => { if (active) setFailed(true); },
    );
    return () => { active = false; };
  }, [law]);

  if (failed) return <p role="alert">解説を読み込めませんでした。法令を選び直してください。</p>;
  if (!notes) return <p role="status">解説を読み込んでいます。</p>;
  // JSON の整数キーをそのまま列挙すると枝番が末尾に回る。
  const slugs = Object.keys(notes).sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  return (
    <>
      <select aria-label="解説の条番号" className={selectStyle} value={slug} onChange={(e) => setSlug(e.target.value)}>
        <option value="">条番号を選択</option>
        {slugs.map((id) => <option key={id} value={id}>{articleNumber(id)}</option>)}
      </select>
      {notes[slug] && (
        <div className="sm:col-span-2" aria-live="polite">
          <ArticleNoteView lawId={law.id} slug={slug} note={notes[slug]} />
        </div>
      )}
    </>
  );
}

export function ArticleNotePicker() {
  const [lawId, setLawId] = useState("");
  const law = noteLaws.find(({ id }) => id === lawId);
  return (
    <section aria-label="法令と条番号から解説を読む" className="my-6">
      <h2 className="mb-3 text-lg font-bold text-slate-900">条文の要点と現場での確認例</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <select aria-label="解説の法令" className={selectStyle} value={lawId} onChange={(e) => setLawId(e.target.value)}>
          <option value="">法令を選択</option>
          {noteLaws.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
        </select>
        {law && <ArticlePicker key={law.id} law={law} />}
      </div>
    </section>
  );
}
