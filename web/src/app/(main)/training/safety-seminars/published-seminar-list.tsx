"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Clock3, FileDown, Presentation, Users } from "lucide-react";
import type { PublishedSafetySeminar } from "@/data/safety-seminars/themes";

export function PublishedSeminarList({ seminars }: { seminars: readonly PublishedSafetySeminar[] }) {
  const [duration, setDuration] = useState("");
  const [audience, setAudience] = useState("");
  const [format, setFormat] = useState("");
  const durations = Array.from(new Set(seminars.map((seminar) => seminar.standardDuration)));
  const audiences = Array.from(new Set(seminars.map((seminar) => seminar.audience)));
  const formats = Array.from(new Set(seminars.flatMap((seminar) => seminar.formats)));
  const visible = seminars.filter((seminar) =>
    (!duration || seminar.standardDuration === duration) &&
    (!audience || seminar.audience === audience) &&
    (!format || seminar.formats.includes(format))
  );

  return (
    <>
      <details className="mt-3 rounded-xl border border-slate-300 bg-white px-3 dark:border-slate-700 dark:bg-slate-900">
        <summary className="ui-press min-h-11 cursor-pointer py-3 text-sm font-bold">教材を絞り込む</summary>
        <div className="grid gap-3 pb-3 sm:grid-cols-3">
          <label className="text-sm font-bold">
            標準時間
            <select aria-label="標準時間で絞り込む" value={duration} onChange={(event) => setDuration(event.target.value)} className="mt-1 block min-h-11 w-full rounded-lg border border-slate-400 bg-white px-3 text-sm font-normal text-slate-950">
              <option value="">すべて</option>
              {durations.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
          <label className="text-sm font-bold">
            対象
            <select aria-label="対象で絞り込む" value={audience} onChange={(event) => setAudience(event.target.value)} className="mt-1 block min-h-11 w-full rounded-lg border border-slate-400 bg-white px-3 text-sm font-normal text-slate-950">
              <option value="">すべて</option>
              {audiences.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
          <label className="text-sm font-bold">
            形式
            <select aria-label="形式で絞り込む" value={format} onChange={(event) => setFormat(event.target.value)} className="mt-1 block min-h-11 w-full rounded-lg border border-slate-400 bg-white px-3 text-sm font-normal text-slate-950">
              <option value="">すべて</option>
              {formats.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
        </div>
      </details>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p role="status" className="text-sm font-bold text-slate-700 dark:text-slate-200">公開教材 {visible.length}件</p>
        {(duration || audience || format) && (
          <button
            type="button"
            onClick={() => { setDuration(""); setAudience(""); setFormat(""); }}
            className="ui-press inline-flex min-h-11 items-center rounded-lg border border-slate-400 bg-white px-4 py-2 text-sm font-bold text-slate-800 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-700/30"
          >
            絞り込みを解除
          </button>
        )}
      </div>
      {visible.length === 0 ? (
        <p className="mt-3 rounded-xl border border-slate-300 bg-white p-4 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">条件に合う公開教材はありません。条件を変えてください。</p>
      ) : (
        <div className="mt-3 grid gap-6">
          {visible.map((published, index) => (
            <article key={published.id} data-seminar-status="published" data-seminar-id={published.id} className="rounded-2xl border border-slate-300 bg-white p-4 dark:border-slate-500 dark:bg-slate-900">
              <h3 className="text-lg font-black sm:text-xl">
                <Link href={published.href} className="ui-press inline-flex min-h-11 items-center gap-2 text-emerald-800 underline underline-offset-4 dark:text-emerald-300">
                  {published.title}
                  <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
                </Link>
              </h3>
              {index === 0 && !duration && !audience && !format ? <p className="text-xs font-bold text-amber-950 dark:text-amber-200">おすすめ</p> : null}
              <p className="mt-2 flex items-start gap-2 text-sm text-slate-700 dark:text-slate-200"><Users className="h-4 w-4 shrink-0" aria-hidden="true" />対象：{published.audience}</p>
              <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-700 dark:text-slate-200">
                <li className="flex items-center gap-1"><Clock3 className="h-4 w-4 shrink-0" aria-hidden="true" />{published.standardDuration}</li>
                <li className="flex items-center gap-1"><Presentation className="h-4 w-4 shrink-0" aria-hidden="true" />{published.slideCount}枚</li>
                <li className="flex items-center gap-1"><FileDown className="h-4 w-4 shrink-0" aria-hidden="true" />{published.formats.join("・")}</li>
              </ul>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
