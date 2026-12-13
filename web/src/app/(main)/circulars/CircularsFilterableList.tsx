"use client";

import { useDeferredValue, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { Search, X, FileText, Landmark, BookOpen, ListFilter, ChevronDown } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { MhlwNotice, MhlwNoticeDocType } from "@/data/mhlw-notices";
import { FavoriteButton } from "@/components/favorites/favorite-button";
import { CopyCitationButton } from "@/components/favorites/copy-citation-button";
import { formatNoticeCitation } from "@/lib/favorites";
import { matchesNoticeSearch, NOTICE_CATEGORY_LABELS } from "@/lib/notice-search-normalize";
import { ConclusionCard } from "@/components/ui/conclusion-card";

// 検索対象はページから渡される原文照合済みの文書のみ。
// 柱C-6/柱0: 初期表示は INITIAL_RENDER 件のみ（旧 200 件一括描画で約39,461px・スクロール負荷大）。
// 「さらに表示」で PAGE_STEP 件ずつ伸ばす＝ファーストビューを軽く、必要な人だけ深掘り。

const DOC_TYPES: { value: MhlwNoticeDocType | "all"; label: string; Icon: LucideIcon }[] = [
  { value: "all", label: "すべて", Icon: ListFilter },
  { value: "通達", label: "通達", Icon: FileText },
  { value: "告示", label: "告示", Icon: Landmark },
  { value: "指針", label: "指針", Icon: BookOpen },
];

const INITIAL_RENDER = 24;
const PAGE_STEP = 24;

export function CircularsFilterableList({ all, children }: { all: MhlwNotice[]; children?: ReactNode }) {
  const [q, setQ] = useState("");
  const [docType, setDocType] = useState<MhlwNoticeDocType | "all">("all");
  const [yearFrom, setYearFrom] = useState<string>("");
  const [yearTo, setYearTo] = useState<string>("");
  const [visibleCount, setVisibleCount] = useState(INITIAL_RENDER);
  const deferredQ = useDeferredValue(q);

  // 柱C-11: データ鮮度表示。all は呼び出し元(page.tsx)で発出日降順に整列済みなので
  // 先頭要素の発出日が「収録通達のうち最も新しいもの」＝捏造のない実データ由来の鮮度指標。
  const latestIssuedDate = all[0]?.issuedDateRaw ?? all[0]?.issuedDate ?? null;

  const yearRange = useMemo(() => {
    const years = all
      .map((n) => (n.issuedDate ? Number.parseInt(n.issuedDate.slice(0, 4), 10) : NaN))
      .filter((y) => Number.isFinite(y));
    if (years.length === 0) return { min: 2000, max: new Date().getFullYear() };
    return { min: Math.min(...years), max: Math.max(...years) };
  }, [all]);

  const filtered = useMemo(() => {
    const yFrom = yearFrom ? Number.parseInt(yearFrom, 10) : null;
    const yTo = yearTo ? Number.parseInt(yearTo, 10) : null;
    return all.filter((n) => {
      if (docType !== "all" && n.docType !== docType) return false;
      if (yFrom != null || yTo != null) {
        const year = n.issuedDate ? Number.parseInt(n.issuedDate.slice(0, 4), 10) : null;
        if (year == null) return false;
        if (yFrom != null && year < yFrom) return false;
        if (yTo != null && year > yTo) return false;
      }
      return matchesNoticeSearch(n, deferredQ);
    });
  }, [all, deferredQ, docType, yearFrom, yearTo]);

  // 絞り込み条件が変わったら表示件数を初期値へ戻す（ファーストビューを軽く保つ）。
  // 描画中に前回条件と比較して調整する React 公式パターン（effect での setState を避ける）。
  const filterKey = `${deferredQ}|${docType}|${yearFrom}|${yearTo}`;
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (filterKey !== prevFilterKey) {
    setPrevFilterKey(filterKey);
    setVisibleCount(INITIAL_RENDER);
  }

  const shown = filtered.slice(0, visibleCount);
  const hasMore = filtered.length > visibleCount;
  const hits = filtered.length;

  const reset = () => {
    setQ("");
    setDocType("all");
    setYearFrom("");
    setYearTo("");
  };

  const reversedYears = !!yearFrom && !!yearTo && Number(yearFrom) > Number(yearTo);
  const hasFilter = !!q || docType !== "all" || !!yearFrom || !!yearTo;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="件名・文書番号などで検索"
              aria-label="通達・告示・指針のキーワード検索"
              className="min-h-11 w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-14 text-sm text-slate-900 shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            />
            {q && (
              <button
                type="button"
                onClick={() => setQ("")}
                aria-label="検索キーワードをクリア"
                className="absolute right-2 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {DOC_TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setDocType(t.value)}
                aria-pressed={docType === t.value}
                className={`ui-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                  docType === t.value
                    ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"
                    : "border-slate-300 bg-white text-slate-700 hover:border-emerald-400 hover:bg-emerald-50"
                }`}
              >
                <t.Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {t.label}
                <span className="text-xs">{t.value === "all" ? all.length : all.filter((n) => n.docType === t.value).length}件</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col text-[11px] font-semibold text-slate-700">
              <span>発出年（開始）</span>
              <input
                type="number"
                inputMode="numeric"
                value={yearFrom}
                onChange={(e) => { if (/^\d{0,4}$/.test(e.target.value)) setYearFrom(e.target.value); }}
                aria-invalid={reversedYears}
                placeholder={String(yearRange.min)}
                className="mt-1 min-h-11 w-24 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-200"
              />
            </label>
            <span className="pb-2 text-xs text-slate-400">〜</span>
            <label className="flex flex-col text-[11px] font-semibold text-slate-700">
              <span>発出年（終了）</span>
              <input
                type="number"
                inputMode="numeric"
                value={yearTo}
                onChange={(e) => { if (/^\d{0,4}$/.test(e.target.value)) setYearTo(e.target.value); }}
                aria-invalid={reversedYears}
                placeholder={String(yearRange.max)}
                className="mt-1 min-h-11 w-24 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-200"
              />
            </label>
            {hasFilter && (
              <button
                type="button"
                onClick={reset}
                className="ui-press ml-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                条件をクリア
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 結論カード: いまの状態=該当件数をデカ数字で（柱0ビジュアルファースト） */}
      {hits > 0 ? (
        <ConclusionCard
          tone="info"
          value={hits.toLocaleString("ja-JP")}
          unit="件"
          title="該当"
          description={`全${all.length.toLocaleString("ja-JP")}件から${hasFilter ? "絞り込み" : "全件表示"}中${
            latestIssuedDate ? `／収録最新発出: ${latestIssuedDate}` : ""
          }`}
        />
      ) : (
        <ConclusionCard
          tone="warning"
          title={reversedYears ? "発出年を確認" : all.length ? "該当なし" : "掲載なし"}
          description={reversedYears
            ? "開始年を終了年以前にしてください。年を指定しない欄は空欄にします。"
            : all.length
            ? "「条件をクリア」で一覧に戻れます。未掲載の文書は厚生労働省のサイトで探せます。"
            : "原文を確認した文書はまだありません。"}
        />
      )}

      {shown.length > 0 && (
        <ul className="space-y-2">
          {shown.map((n) => (
            <li
              key={n.id}
              className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition hover:border-emerald-300"
            >
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-bold text-slate-700">
                  {n.docType}
                </span>
                <span>{NOTICE_CATEGORY_LABELS[n.category] ?? n.category}</span>
                {n.noticeNumber ? <span>{n.noticeNumber}</span> : null}
                <time dateTime={n.issuedDate ?? undefined}>{n.issuedDateRaw ?? n.issuedDate}</time>
                {n.issuer ? <span>{n.issuer}</span> : null}
                {/* P0-016 (usability-audit-day3): 通達の引用コピー + お気に入り */}
                <span className="ml-auto flex items-center gap-1.5">
                  <CopyCitationButton
                    text={formatNoticeCitation({
                      title: n.title,
                      issuer: n.issuer ?? undefined,
                      noticeNumber: n.noticeNumber ?? undefined,
                      issuedDate: n.issuedDateRaw ?? n.issuedDate ?? undefined,
                      url: `https://www.anzen-ai-portal.jp/circulars/${n.id}`,
                    })}
                  />
                  <FavoriteButton
                    kind="notice"
                    id={n.id}
                    title={n.title}
                    subtitle={`${n.docType}${n.noticeNumber ? ` ・ ${n.noticeNumber}` : ""}${n.issuer ? ` ・ ${n.issuer}` : ""}`}
                    href={`/circulars/${n.id}`}
                  />
                </span>
              </div>
              <Link
                href={`/circulars/${n.id}`}
                className="mt-1 block text-sm font-semibold text-slate-900 hover:text-emerald-700"
              >
                {n.title}
              </Link>
            </li>
          ))}
        </ul>
      )}

      {hasMore && (
        <div className="flex flex-col items-center gap-1 pt-1">
          <button
            type="button"
            onClick={() => setVisibleCount((c) => c + PAGE_STEP)}
            className="ui-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-emerald-300 bg-white px-6 py-2.5 text-sm font-bold text-emerald-800 shadow-sm hover:bg-emerald-50"
          >
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
            さらに表示（残り {(filtered.length - visibleCount).toLocaleString("ja-JP")}件）
          </button>
          <p className="text-[11px] text-slate-500">
            {shown.length.toLocaleString("ja-JP")} / {filtered.length.toLocaleString("ja-JP")}件 表示中
          </p>
        </div>
      )}
      {children}
    </div>
  );
}
