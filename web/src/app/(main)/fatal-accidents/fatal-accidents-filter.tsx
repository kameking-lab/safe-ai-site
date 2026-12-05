"use client";

import { ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, type TransitionStartFunction } from "react";
import type { SeriousCaseFilters } from "@/lib/accident-news/serious-cases";

export type SelectedFilters = {
  industry: string;
  type: string;
  year: string;
  q: string;
};

export function FatalAccidentsFilter({
  options,
  selected,
  keyword,
  onKeywordChange,
  onKeywordSearch,
  pending,
  startTransition,
}: {
  options: SeriousCaseFilters;
  selected: SelectedFilters;
  keyword: string;
  onKeywordChange: (keyword: string) => void;
  onKeywordSearch: () => void;
  pending: boolean;
  startTransition: TransitionStartFunction;
}) {
  const router = useRouter();

  const pushWith = useCallback(
    (patch: Partial<SelectedFilters>) => {
      const next = { ...selected, ...patch };
      const params = new URLSearchParams();
      if (next.industry) params.set("industry", next.industry);
      if (next.type) params.set("type", next.type);
      if (next.year) params.set("year", next.year);
      const qs = params.toString();
      startTransition(() => {
        router.push(qs ? `/fatal-accidents?${qs}` : "/fatal-accidents");
      });
    },
    [router, selected, startTransition],
  );

  return (
    <>
      <form
        action="/fatal-accidents"
        method="get"
        className="grid grid-cols-3 items-end gap-2 print:hidden"
        aria-busy={pending}
        onSubmit={(e) => {
          e.preventDefault();
          onKeywordSearch();
        }}
      >
        <div className="col-span-3 flex items-end gap-2">
          <label className="min-w-0 flex-1 text-xs font-semibold text-portal-muted" data-fatal-accidents-keyword="">
            キーワード
            <input value={keyword} onChange={(event) => onKeywordChange(event.target.value)}
              placeholder="作業・起因物など" maxLength={200}
              className="mt-1 block min-h-11 w-full rounded-lg border border-portal-border bg-portal-surface px-3 text-base text-foreground" />
          </label>
          <button type="submit" data-primary-action="true"
            className="ui-press min-h-11 rounded-lg bg-emerald-700 px-4 text-sm font-bold text-white hover:bg-emerald-800">
            検索
          </button>
        </div>
        {([
          ["industry", "業種", options.industries.map((item) => item.value)],
          ["type", "事故型", options.types.map((item) => item.value)],
          ["year", "年", options.years.map(String)],
        ] as const).map(([name, label, values]) => (
          <label key={name} className="min-w-0 text-xs font-semibold text-portal-muted">
            {label}
            <span className="relative mt-1 flex min-h-11 items-center rounded-lg border border-portal-border bg-portal-surface px-2 py-1 text-sm text-foreground focus-within:outline-2 focus-within:outline-brand-primary">
              <span aria-hidden="true" className="min-w-0 flex-1 leading-tight" data-fatal-accidents-js-only="">
                {selected[name] ? selected[name] + (name === "year" ? "年" : "") : "すべて"}
              </span>
              <ChevronDown size={14} aria-hidden="true" data-fatal-accidents-js-only="" />
              <select name={name} aria-label={label} value={selected[name]}
                onChange={(event) => pushWith({ [name]: event.target.value })}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0">
                <option value="">すべて</option>
                {values.map((value) => <option key={value} value={value}>{name === "year" ? value + "年" : value}</option>)}
              </select>
            </span>
          </label>
        ))}
      </form>
      <noscript>
        <style>{`[data-fatal-accidents-keyword],[data-fatal-accidents-js-only]{display:none!important}#fatal-accidents-search select{opacity:1}`}</style>
        <p className="mt-2 text-xs text-slate-600">
          業種・事故型・年を選び「検索」を押してください。
        </p>
      </noscript>
      {pending && (
        <span
          role="status"
          aria-live="polite"
          className="sr-only"
          data-fatal-accidents-filter-pending
        >
          検索結果を更新しています。更新完了までは前回の結果を表示しています。
        </span>
      )}
    </>
  );
}
