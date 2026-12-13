"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { SeriousCase } from "@/lib/accident-news/serious-cases";
import type { SelectedFilters } from "./fatal-accidents-filter";
import { buildFatalAccidentsPageHref } from "./fatal-accidents-url";
import { hasNarrative } from "@/lib/accident-news/public-record-display";
import { FatalCaseNarrative } from "./fatal-case-narrative";

function CaseSummary({ item }: { item: SeriousCase }) {
  return (
    <>
      <span className="font-bold text-rose-700">{item.type ?? "死亡災害"}</span>
      <span className="ml-2 font-semibold text-sky-800">{item.industry}</span>
      <span className="ml-2 text-slate-600">{item.year}年{item.month ? `${item.month}月` : ""}</span>
      {item.cause && <span className="ml-2">起因物分類　{item.cause}</span>}
      {hasNarrative(item)
        ? <span className="mt-1 block"><FatalCaseNarrative item={item} /></span>
        : <span className="ml-2 text-xs text-slate-600">本文なし</span>}
    </>
  );
}

export function FatalSimilarCases({
  seed,
  initialCases,
  selected,
  appliedKeyword,
  page,
}: {
  seed: SeriousCase;
  initialCases: SeriousCase[];
  selected: SelectedFilters;
  appliedKeyword: string;
  page: number;
}) {
  const useServerResults = selected.q === appliedKeyword;
  const [fetched, setFetched] = useState<{ keyword: string; cases: SeriousCase[] | null }>();
  const cases = useServerResults ? initialCases : fetched?.keyword === appliedKeyword ? fetched.cases : undefined;
  const { industry, type, year } = selected;
  const focus = seed.id;
  useEffect(() => {
    if (useServerResults) return;
    const controller = new AbortController();
    void fetch("/api/accident-news/search", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ focus, industry, type, year, q: appliedKeyword }),
      signal: controller.signal,
    }).then(async (response) => {
      if (!response.ok) throw new Error("similar_search_failed");
      const result: { similarCases: SeriousCase[] } = await response.json();
      if (!controller.signal.aborted) setFetched({ keyword: appliedKeyword, cases: result.similarCases });
    }).catch(() => {
      if (!controller.signal.aborted) setFetched({ keyword: appliedKeyword, cases: null });
    });
    return () => controller.abort();
  }, [appliedKeyword, focus, industry, type, useServerResults, year]);

  return (
    <section id="fatal-similar-cases" aria-label="選択した事例と似た事例" className="mt-3 scroll-mt-24 rounded-xl border-2 border-orange-300 bg-orange-50/60 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold text-orange-900">選択した事例と似た事例</p>
        <Link
          href={`${buildFatalAccidentsPageHref(selected, page)}#fatal-case-${focus}`}
          prefetch={false}
          className="inline-flex min-h-11 items-center text-xs font-semibold text-slate-600 hover:underline"
        >
          × 解除
        </Link>
      </div>
      <p className="mt-1 text-sm text-slate-800">
        <CaseSummary item={seed} />
      </p>
      {cases?.length ? (
        <ul aria-label="似た事例の一覧" className="mt-2 space-y-1">
          {cases.map((item) => (
            <li key={item.id} className="rounded-lg bg-white/80 p-2 text-[13px]">
              <CaseSummary item={item} />
            </li>
          ))}
        </ul>
      ) : (
        <p role="status" className="mt-2 text-xs text-slate-600">
          {cases === undefined
            ? "似た事例を検索しています…"
            : cases === null
              ? "似た事例を取得できませんでした。"
              : "条件に合う似た事例はありません。"}
        </p>
      )}
    </section>
  );
}
