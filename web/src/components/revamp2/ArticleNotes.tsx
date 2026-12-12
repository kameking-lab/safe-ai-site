import Link from "next/link";
import type { getArticleNotes } from "@/lib/revamp2/articleNotes";

type Notes = NonNullable<Awaited<ReturnType<typeof getArticleNotes>>>;

export function ArticleNotes({ notes }: { notes: Notes }) {
  return (
    <section
      aria-label="条文の解説"
      className="space-y-4 rounded-xl border border-teal-200 bg-teal-50/50 p-4 text-sm leading-7 text-slate-800 sm:p-5"
    >
      <p className="text-slate-700">
        条文本文をもとにした解説で、正確な内容は条文本文を確認してください。
      </p>
      <NoteList title="要点" items={notes.points} />
      <NoteList title="現場での具体例" items={notes.examples} />
      {notes.related.length > 0 && (
        <div>
          <h2 className="text-base font-bold text-slate-900">関連する条文</h2>
          <ul className="mt-1 space-y-2">
            {notes.related.map(({ path, label, note }, index) => (
              <li key={index}>
                <Link href={path} className="font-semibold text-teal-800 underline underline-offset-4 hover:text-teal-950">
                  {label}
                </Link>
                {note && <p>{note}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function NoteList({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div>
      <h2 className="text-base font-bold text-slate-900">{title}</h2>
      <ul className="mt-1 list-disc space-y-1 pl-5 marker:text-teal-700">
        {items.map((item, index) => <li key={index}>{item}</li>)}
      </ul>
    </div>
  );
}
