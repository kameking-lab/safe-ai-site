"use client";

import Link from "next/link";
import { workplaceSizeLabel } from "@/lib/accidents-analytics/buckets";
import { useRouter } from "next/navigation";
import { Printer } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { FatalCaseActions } from "@/components/fatal-accidents/fatal-case-actions";
import { hasNarrative } from "@/lib/accident-news/public-record-display";
import { FatalCaseNarrative } from "./fatal-case-narrative";
import type {
  SeriousCase,
  SeriousCaseFilters,
  SeriousCasePage,
} from "@/lib/accident-news/serious-cases";
import {
  FatalAccidentsFilter,
  type SelectedFilters,
} from "./fatal-accidents-filter";
import { buildFatalAccidentsPageHref } from "./fatal-accidents-url";
import { FatalSimilarCases } from "./fatal-similar-cases";

const PAGE_SIZE = 30;

type BrowserResult = SeriousCasePage & {
  page: number;
  pageCount: number;
};

export function FatalAccidentsBrowser({
  options,
  selected,
  initialResult,
  initialPage,
  initialPageCount,
  related,
}: {
  options: SeriousCaseFilters;
  selected: SelectedFilters;
  initialResult: SeriousCasePage;
  initialPage: number;
  initialPageCount: number;
  related?: { seed: SeriousCase; cases: SeriousCase[] };
}) {
  const router = useRouter();
  const [navigating, startTransition] = useTransition();
  const [appliedKeyword, setAppliedKeyword] = useState(selected.q);
  const [failed, setFailed] = useState(false);
  const [keyword, setKeyword] = useState(selected.q);
  const [result, setResult] = useState<BrowserResult>({
    ...initialResult,
    page: initialPage,
    pageCount: initialPageCount,
  });
  const [isPending, setIsPending] = useState(false);
  const pending = isPending || navigating;
  const abortRef = useRef<AbortController | null>(null);
  const fixedFilterKey = `${selected.industry}\u0000${selected.type}\u0000${selected.year}`;
  const previousFixedFilterKey = useRef(fixedFilterKey);
  const resultRoute = buildFatalAccidentsPageHref(selected, initialPage);
  const previousResultRoute = useRef(resultRoute);

  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    // A focus-only navigation preserves results fetched through POST and their page.
    if (previousResultRoute.current === resultRoute) return;
    previousResultRoute.current = resultRoute;
    abortRef.current?.abort();
    setAppliedKeyword(selected.q);
    setFailed(false);
    setResult({
      ...initialResult,
      page: initialPage,
      pageCount: initialPageCount,
    });
  }, [initialPage, initialPageCount, initialResult, resultRoute, selected.q]);

  const search = useCallback(
    async (page = 1, query = keyword) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setIsPending(true);
      setFailed(false);
      try {
        const response = await fetch("/api/accident-news/search", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            industry: selected.industry,
            type: selected.type,
            year: selected.year,
            q: query,
            page,
          }),
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("search_failed");
        const next = (await response.json()) as BrowserResult;
        if (controller.signal.aborted) return;
        setResult(next);
        setAppliedKeyword(query.trim());
      } catch {
        if (!controller.signal.aborted) {
          setFailed(true);
        }
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
          setIsPending(false);
        }
      }
    },
    [keyword, selected.industry, selected.type, selected.year],
  );

  useEffect(() => {
    if (previousFixedFilterKey.current === fixedFilterKey) return;
    previousFixedFilterKey.current = fixedFilterKey;
    if (keyword.trim()) void search(1);
  }, [fixedFilterKey, keyword, search]);

  const clear = () => {
    setKeyword("");
    if (selected.year || selected.type || selected.industry || selected.q) {
      startTransition(() => router.push("/fatal-accidents", { scroll: false }));
    } else {
      void search(1, "");
    }
  };
  const hasFilter = Boolean(selected.industry || selected.type || selected.year || keyword || appliedKeyword);

  return (
    <>
      <div id="fatal-accidents-search" className="mt-3 scroll-mt-24">
        <FatalAccidentsFilter
          options={options}
          selected={selected}
          keyword={keyword}
          onKeywordChange={setKeyword}
          onKeywordSearch={() => void search(1)}
          pending={pending}
          startTransition={startTransition}
        />
      </div>

      {related && (
        <FatalSimilarCases
          key={`${related.seed.id}:${resultRoute}`}
          seed={related.seed}
          initialCases={related.cases}
          selected={selected}
          appliedKeyword={appliedKeyword}
          page={initialPage}
        />
      )}
      <section aria-label="検索結果" aria-busy={pending}
        className="mt-3 rounded-xl border border-portal-border bg-portal-surface p-3">
        <div className="flex items-center justify-between gap-2">
          <p role="status" className={pending ? "opacity-50" : ""}>
            <span className="text-4xl font-black tabular-nums">{result.total.toLocaleString()}</span>
            <span className="ml-1 font-bold">件</span>
          </p>
          <button type="button" onClick={clear} data-fatal-accidents-js-only=""
            disabled={!hasFilter} className="ui-press min-h-11 px-2 text-xs font-bold underline disabled:invisible">
            条件クリア
          </button>
        </div>
        {result.topTypes.length > 0 && (
          <ul aria-label="事故型の内訳 上位3種" className={`mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-portal-muted ${pending ? "opacity-50" : ""}`}>
            {result.topTypes.map(({ value, count }) => <li key={value}>{value} {count}件</li>)}
          </ul>
        )}
        {result.cases.some((item) => item.detailPath) && (
          <p className="mt-2 text-xs leading-5 text-portal-muted">
            本文のある事例を先に表示します。下線のある本文から詳細と出典を確認できます。
          </p>
        )}
        {result.cases.some((item) => !hasNarrative(item)) && (
          <p className="mt-2 text-xs leading-5 text-portal-muted">
            「本文なし」の事例は発生状況の文章を掲載していません。業種・事故型・起因物で比較できます。
          </p>
        )}
      </section>
      {failed && <p role="alert" className="mt-2 text-sm">検索結果を更新できませんでした。もう一度検索してください。</p>}
      <ul
        className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3"
        aria-busy={pending}
        data-fatal-accidents-results
        data-result-count={result.cases.length}
        data-result-total={result.total}
      >
        {result.cases.map((item) => (
          <FatalAccidentCard
            key={item.id}
            item={item}
            similarHref={`${buildFatalAccidentsPageHref(selected, initialPage, item.id)}#fatal-similar-cases`}
          />
        ))}
      </ul>

      <div className="mt-4 flex justify-end" data-fatal-accidents-js-only="">
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-[44px] items-center text-xs font-bold text-sky-800 underline underline-offset-4"
        >
          <Printer className="mr-1 inline h-3.5 w-3.5 align-[-2px]" aria-hidden="true" />
          このページを印刷
        </button>
      </div>

      {result.pageCount > 1 && (
        <nav
          data-fatal-accidents-client-pagination=""
          aria-label="死亡事故データベースの検索結果ページ"
          className="mt-4 flex items-center justify-center gap-3"
        >
          <button
            type="button"
            disabled={result.page <= 1 || pending}
            onClick={() => void search(result.page - 1, appliedKeyword)}
            className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 disabled:opacity-40"
          >
            ← 前の{PAGE_SIZE}件
          </button>
          <span className="text-sm font-semibold text-slate-700">
            {result.page} / {result.pageCount} ページ
          </span>
          <button
            type="button"
            disabled={result.page >= result.pageCount || pending}
            onClick={() => void search(result.page + 1, appliedKeyword)}
            className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 disabled:opacity-40"
          >
            次の{PAGE_SIZE}件 →
          </button>
        </nav>
      )}

      <noscript>
        <style>{`[data-fatal-accidents-client-pagination]{display:none!important}`}</style>
        {initialPageCount > 1 ? (
          <nav
            aria-label="死亡事故データベースの検索結果ページ"
            className="mt-4 flex flex-wrap items-center justify-center gap-3"
          >
            {initialPage > 1 ? (
              <a
                href={buildFatalAccidentsPageHref(selected, initialPage - 1)}
                className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700"
              >
                ← 前の{PAGE_SIZE}件
              </a>
            ) : null}
            <span className="text-sm font-semibold text-slate-700">
              {initialPage} / {initialPageCount} ページ
            </span>
            {initialPage < initialPageCount ? (
              <a
                href={buildFatalAccidentsPageHref(selected, initialPage + 1)}
                className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700"
              >
                次の{PAGE_SIZE}件 →
              </a>
            ) : null}
          </nav>
        ) : null}
      </noscript>

      {result.cases.length === 0 && (
        <p
          className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500"
          data-fatal-accidents-empty
        >
          該当する事例がありません。条件を変えてお試しください。
        </p>
      )}
    </>
  );
}

function FatalAccidentCard({ item, similarHref }: { item: SeriousCase; similarHref: string }) {
  return (
    <li id={`fatal-case-${item.id}`} className="scroll-mt-24 rounded-xl border border-slate-200 bg-white p-3">
      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        {item.type && (
          <span className="rounded-full bg-rose-100 px-2 py-0.5 font-bold text-rose-800">{item.type}</span>
        )}
        {item.industry && (
          <span className="rounded-full bg-sky-100 px-2 py-0.5 font-bold text-sky-800">{item.industry}</span>
        )}
        <span className="text-slate-500">{item.year}年{item.month ? `${item.month}月` : ""}</span>
        {!hasNarrative(item) && <span className="text-slate-600">本文なし</span>}
      </div>
      {hasNarrative(item) && (
        <p className="mt-1 text-sm leading-snug text-slate-800">
          <FatalCaseNarrative item={item} />
        </p>
      )}
      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-slate-500">
        {item.cause && <span>起因物分類: {item.cause}</span>}
        {item.workplaceSize && <span>規模: {workplaceSizeLabel(item.workplaceSize)}</span>}
        {item.type && item.sameTypeTotal > 0 && (
          <span className="font-semibold text-rose-700">全収録年の同じ事故型 {item.sameTypeTotal}件</span>
        )}
      </div>
      <FatalCaseActions item={item}>
        <Link href={similarHref} prefetch={false} className="ui-press inline-flex min-h-11 items-center font-semibold text-orange-700 hover:underline">
          似た事例 →
        </Link>
      </FatalCaseActions>
    </li>
  );
}
