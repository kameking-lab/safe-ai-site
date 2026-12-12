"use client";

import { useMemo, useRef, useState } from "react";
import {
  Search,
  ExternalLink,
  FileText,
  Scale,
  BookOpen,
  Megaphone,
  ShieldCheck,
  Filter,
  X,
} from "lucide-react";
import type { MhlwNotice } from "@/data/mhlw-notices";
import { normalizeNoticeSearch } from "@/lib/notice-search-normalize";
import type { MhlwLeaflet } from "@/data/mhlw-leaflets";
import {
  BindingBadge,
  FreshnessBadge,
  freshnessFromDate,
} from "@/components/LegalDocBadge";

type Tab = "通達" | "告示" | "指針" | "リーフレット";

const TABS: { id: Tab; icon: typeof FileText; activeCls: string }[] = [
  {
    id: "通達",
    icon: FileText,
    activeCls: "border-blue-600 bg-blue-50 text-blue-900",
  },
  {
    id: "告示",
    icon: Scale,
    activeCls: "border-amber-600 bg-amber-50 text-amber-900",
  },
  {
    id: "指針",
    icon: ShieldCheck,
    activeCls: "border-emerald-600 bg-emerald-50 text-emerald-900",
  },
  {
    id: "リーフレット",
    icon: Megaphone,
    activeCls: "border-rose-600 bg-rose-50 text-rose-900",
  },
];

const NOTICE_CATEGORY_LABELS: Record<string, string> = {
  general: "一般",
  chemicals: "化学物質",
  "heat-stroke": "熱中症",
  asbestos: "石綿",
  "mental-health": "メンタルヘルス",
  "health-checkup": "健康診断",
  construction: "建設業",
  forestry: "林業",
  dust: "粉じん・じん肺",
  radiation: "電離放射線",
  "noise-vibration": "騒音・振動",
  smoking: "受動喫煙",
  "foreign-workers": "外国人労働者",
  "aged-workers": "高年齢労働者",
  freelance: "フリーランス・一人親方",
  "infectious-disease": "感染症",
  training: "教育",
  "risk-assessment": "リスクアセスメント",
  machinery: "機械災害",
};

const LEAFLET_CATEGORY_LABELS: Record<string, string> = {
  general: "安全衛生（横断）",
  safety: "安全関係",
  "occupational-health": "労働衛生",
  chemicals: "化学物質",
  licenses: "免許等",
  other: "その他",
};

const TARGET_LABELS: Record<string, string> = {
  general: "一般",
  employer: "事業者向け",
  worker: "労働者向け",
  "foreign-worker": "外国人労働者向け",
  medical: "医療従事者向け",
};

const PAGE_SIZE = 20;

// 索引のURLが差し替わったら、古い確認結果を新しい資料に引き継がない。
const LEAFLET_404_CHECKS = new Map([
  ["https://www.mhlw.go.jp/content/001617468.pdf", "2026-12-12"],
  ["https://www.mhlw.go.jp/content/000567690.pdf", "2026-12-12"],
  ["https://www.mhlw.go.jp/content/000793417.pdf", "2026-12-12"],
]);

export function ResourcesClient({
  notices,
  leaflets,
}: {
  notices: MhlwNotice[];
  leaflets: MhlwLeaflet[];
}) {
  const [tab, setTab] = useState<Tab>("通達");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [binding, setBinding] = useState("");
  const [year, setYear] = useState("");
  const [page, setPage] = useState(1);
  const summary = useRef<HTMLDivElement>(null);

  const noticesByType = useMemo(() => {
    return {
      通達: notices.filter((n) => n.docType === "通達"),
      告示: notices.filter((n) => n.docType === "告示"),
      指針: notices.filter((n) => n.docType === "指針"),
    } as Record<"通達" | "告示" | "指針", MhlwNotice[]>;
  }, [notices]);

  const counts = {
    通達: noticesByType.通達.length,
    告示: noticesByType.告示.length,
    指針: noticesByType.指針.length,
    リーフレット: leaflets.length,
  };

  const noticeYears = useMemo(() => {
    const ys = new Set<string>();
    for (const n of notices) {
      if (n.issuedDate) ys.add(n.issuedDate.slice(0, 4));
    }
    return [...ys].sort((a, b) => b.localeCompare(a));
  }, [notices]);

  const leafletYears = useMemo(() => {
    const ys = new Set<string>();
    for (const l of leaflets) {
      if (l.publishedDate) ys.add(l.publishedDate.slice(0, 4));
    }
    return [...ys].sort((a, b) => b.localeCompare(a));
  }, [leaflets]);

  const filteredNotices = useMemo(() => {
    if (tab === "リーフレット") return [];
    const base = noticesByType[tab as "通達" | "告示" | "指針"];
    const n = normalizeNoticeSearch(query);
    return base.filter((row) => {
      if (category && row.category !== category) return false;
      if (binding && row.bindingLevel !== binding) return false;
      if (year) {
        if (!row.issuedDate || !row.issuedDate.startsWith(year)) return false;
      }
      if (n) {
        const hay = [
          row.title,
          row.noticeNumber || "",
          row.issuer || "",
          row.lawRef || "",
          row.era || "",
        ]
          .map(normalizeNoticeSearch)
          .join(" ");
        if (!hay.includes(n)) return false;
      }
      return true;
    });
  }, [tab, noticesByType, query, category, binding, year]);

  const filteredLeaflets = useMemo(() => {
    if (tab !== "リーフレット") return [];
    const n = normalizeNoticeSearch(query);
    return leaflets.filter((l) => {
      if (category && l.category !== category) return false;
      if (year) {
        if (!l.publishedDate || !l.publishedDate.startsWith(year)) return false;
      }
      if (n) {
        const hay = [
          l.title,
          l.subCategory || "",
          l.categoryLabel,
          LEAFLET_CATEGORY_LABELS[l.category] ?? "",
          TARGET_LABELS[l.target] ?? "",
          l.target,
          ...l.languages,
        ]
          .map(normalizeNoticeSearch)
          .join(" ");
        if (!hay.includes(n)) return false;
      }
      return true;
    });
  }, [tab, leaflets, query, category, year]);

  const categoryOptions =
    tab === "リーフレット" ? LEAFLET_CATEGORY_LABELS : NOTICE_CATEGORY_LABELS;

  const resultCount = tab === "リーフレット" ? filteredLeaflets.length : filteredNotices.length;
  const pageCount = Math.ceil(resultCount / PAGE_SIZE);
  const start = (page - 1) * PAGE_SIZE;
  const end = Math.min(start + PAGE_SIZE, resultCount);

  function moveToPage(next: number) {
    setPage(next);
    summary.current?.focus({ preventScroll: true });
    summary.current?.scrollIntoView({ block: "start" });
  }

  function selectTab(next: Tab) {
    if (next === tab) return;
    setPage(1);
    setTab(next);
    setCategory("");
    setBinding("");
    // 通達の発出年とリーフレットの公開年は選択肢が異なる。
    if (tab === "リーフレット" || next === "リーフレット") setYear("");
  }

  function resetFilters() {
    setPage(1);
    setQuery("");
    setCategory("");
    setBinding("");
    setYear("");
  }

  return (
    <div>
      {/* Tabs */}
      <div role="tablist" className="mb-4 flex flex-wrap gap-2 border-b border-slate-200">
        {TABS.map(({ id, icon: Icon, activeCls }, index) => {
          const active = tab === id;
          return (
            <button
              key={id}
              id={`resources-tab-${index}`}
              role="tab"
              aria-selected={active}
              aria-controls="resources-tabpanel"
              tabIndex={active ? 0 : -1}
              onClick={() => selectTab(id)}
              onKeyDown={(event) => {
                const currentIndex = TABS.findIndex((item) => item.id === id);
                let nextIndex = currentIndex;
                if (event.key === "ArrowRight") {
                  nextIndex = (currentIndex + 1) % TABS.length;
                } else if (event.key === "ArrowLeft") {
                  nextIndex = (currentIndex - 1 + TABS.length) % TABS.length;
                } else if (event.key === "Home") {
                  nextIndex = 0;
                } else if (event.key === "End") {
                  nextIndex = TABS.length - 1;
                } else {
                  return;
                }
                event.preventDefault();
                selectTab(TABS[nextIndex]!.id);
                document.getElementById(`resources-tab-${nextIndex}`)?.focus();
              }}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-t-lg border-b-2 px-4 py-2 text-sm font-semibold transition ${
                active ? activeCls : "border-transparent text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {id}
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-mono text-slate-700">
                {counts[id]}
              </span>
            </button>
          );
        })}
      </div>

      <div
        id="resources-tabpanel"
        role="tabpanel"
        aria-labelledby={`resources-tab-${TABS.findIndex((item) => item.id === tab)}`}
      >
      <h2 className="sr-only">{tab}一覧</h2>
      {/* Filters */}
      <div className="mb-4 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex-1 min-w-[180px]">
            <label htmlFor="resources-query" className="block text-xs font-semibold text-slate-700">
              キーワード検索
            </label>
            <div className="relative mt-1">
              <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="resources-query"
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={tab === "リーフレット" ? "題名・対象者などで検索" : "件名・文書番号などで検索"}
                className="block min-h-[44px] w-full rounded-md border border-slate-300 bg-white py-2 pl-8 pr-2 text-sm shadow-sm focus:border-emerald-500 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="min-w-[160px]">
            <label htmlFor="resources-category" className="block text-xs font-semibold text-slate-700">
              カテゴリ
            </label>
            <select
              id="resources-category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className="mt-1 block min-h-[44px] w-full rounded-md border border-slate-300 bg-white py-2 px-2 text-sm shadow-sm focus:border-emerald-500 focus:ring-emerald-500"
            >
              <option value="">すべて</option>
              {Object.entries(categoryOptions).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          {tab !== "リーフレット" && (
            <div className="min-w-[180px]">
              <label htmlFor="resources-binding" className="block text-xs font-semibold text-slate-700">
                文書区分
              </label>
              <select
                id="resources-binding"
                value={binding}
                onChange={(e) => {
                  setBinding(e.target.value);
                  setPage(1);
                }}
                className="mt-1 block min-h-[44px] w-full rounded-md border border-slate-300 bg-white py-2 px-2 text-sm shadow-sm focus:border-emerald-500 focus:ring-emerald-500"
              >
                <option value="">すべて</option>
                <option value="binding">告示</option>
                <option value="indirect">通達</option>
                <option value="reference">参考</option>
              </select>
            </div>
          )}

          <div className="min-w-[120px]">
            <label htmlFor="resources-year" className="block text-xs font-semibold text-slate-700">
              {tab === "リーフレット" ? "公開年" : "発出年"}
            </label>
            <select
              id="resources-year"
              value={year}
              onChange={(e) => {
                setYear(e.target.value);
                setPage(1);
              }}
              className="mt-1 block min-h-[44px] w-full rounded-md border border-slate-300 bg-white py-2 px-2 text-sm shadow-sm focus:border-emerald-500 focus:ring-emerald-500"
            >
              <option value="">すべて</option>
              {(tab === "リーフレット" ? leafletYears : noticeYears).map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={resetFilters}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <X className="h-3.5 w-3.5" />
            条件クリア
          </button>
        </div>
      </div>

      <div
        ref={summary}
        role="status"
        tabIndex={-1}
        className="mb-2 flex scroll-mt-24 items-center gap-2 text-sm text-slate-700"
      >
        <Filter className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="flex flex-wrap gap-x-2">
          <span>{tab} {counts[tab] === resultCount ? `全${resultCount}件` : `${counts[tab]}件中 ${resultCount}件`}</span>
          {pageCount > 1 && <span>{start + 1}〜{end}件を表示</span>}
        </span>
      </div>
      {pageCount > 1 && (
        <PageControls position="上" page={page} count={pageCount} onMove={moveToPage} />
      )}
      {resultCount === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-700">
          {counts[tab] === 0
            ? `現在、この索引に掲載している${tab}はありません。`
            : "該当する資料がありません。キーワードを短くするか、「条件クリア」で絞り込みを解除してください。"}
        </p>
      ) : tab === "リーフレット" ? (
        <LeafletList items={filteredLeaflets.slice(start, end)} />
      ) : (
        <NoticeList items={filteredNotices.slice(start, end)} />
      )}
      {pageCount > 1 && (
        <PageControls position="下" page={page} count={pageCount} onMove={moveToPage} />
      )}
      </div>
    </div>
  );
}

function PageControls({ position, page, count, onMove }: {
  position: "上" | "下";
  page: number;
  count: number;
  onMove: (page: number) => void;
}) {
  const buttonClass = "min-h-[44px] rounded-md border border-slate-300 bg-white px-3 font-semibold text-emerald-800 hover:bg-emerald-50 disabled:text-slate-400";
  return (
    <nav aria-label={`一覧${position}のページ移動`} className="my-3 flex flex-wrap items-center justify-center gap-2 text-sm">
      <button type="button" className={buttonClass} disabled={page === 1} onClick={() => onMove(page - 1)}>
        前へ
      </button>
      <select
        aria-label="表示ページ"
        value={page}
        onChange={(event) => onMove(Number(event.target.value))}
        className="min-h-[44px] rounded-md border border-slate-300 bg-white px-2 text-slate-800"
      >
        {Array.from({ length: count }, (_, index) => (
          <option key={index} value={index + 1}>{index + 1} / {count}</option>
        ))}
      </select>
      <button type="button" className={buttonClass} disabled={page === count} onClick={() => onMove(page + 1)}>
        次へ
      </button>
    </nav>
  );
}

function NoticeList({ items }: { items: MhlwNotice[] }) {
  return (
    <ul className="space-y-2">
      {items.map((n) => {
        const cat = NOTICE_CATEGORY_LABELS[n.category] || n.category;
        return (
          <li
            key={n.id}
            className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4"
          >
            <div className="flex flex-wrap items-center gap-2">
              {n.noticeNumber && (
                <span className="rounded-md bg-blue-100 px-2 py-0.5 text-xs font-mono font-bold text-blue-900">
                  {n.noticeNumber}
                </span>
              )}
              {n.issuedDateRaw && (
                <span className="text-xs text-slate-500">{n.issuedDateRaw}</span>
              )}
              <BindingBadge level={n.bindingLevel} />
              <FreshnessBadge level={freshnessFromDate(n.issuedDate)} />
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                {cat}
              </span>
            </div>
            <h3 className="mt-1 text-sm font-bold leading-snug text-slate-900 sm:text-base">
              {n.title}
            </h3>
            {(n.issuer || n.lawRef) && (
              <p className="mt-1 text-xs text-slate-600">
                {n.issuer && <span>発出機関: {n.issuer}</span>}
                {n.issuer && n.lawRef && <span>　/　</span>}
                {n.lawRef && <span>根拠法: {n.lawRef}</span>}
              </p>
            )}
            <div className="mt-2 flex flex-wrap gap-2 text-xs">
              <a
                href={n.detailUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1 rounded-md bg-blue-600 px-3 py-1.5 font-semibold text-white hover:bg-blue-700"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {n.detailUrl.startsWith("https://www.mhlw.go.jp/") ? "厚生労働省の掲載ページ" : "資料の掲載ページ"}
              </a>
              {n.sourceUrl !== n.detailUrl && (
                <a
                  href={n.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  出典一覧
                </a>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function LeafletList({ items }: { items: MhlwLeaflet[] }) {
  const source = items[0].sourceUrl;
  const sharedSource = items.every((item) => item.sourceUrl === source);
  const hasAvailableLink = items.some((item) => !LEAFLET_404_CHECKS.has(item.pdfUrl ?? ""));
  return (
    <>
      {sharedSource && hasAvailableLink && <LeafletSource url={source} />}
      <ul className="space-y-2">
        {items.map((l) => {
          const cat = LEAFLET_CATEGORY_LABELS[l.category] || l.category;
          const target = TARGET_LABELS[l.target] || l.target;
          const link = l.pdfUrl || l.detailUrl;
          const failedOn = l.pdfUrl && LEAFLET_404_CHECKS.get(l.pdfUrl);
          const isSlide = link?.toLowerCase().endsWith(".pptx");
          const action = l.pdfUrl ? "PDFを開く" : isSlide ? "PPTXをダウンロード" : "詳細を開く";
          const host = link?.startsWith("https://www.mhlw.go.jp/") ? "厚労省" : "外部サイト";
          return (
            <li
              key={l.id}
              className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-900">
                  {cat}
                </span>
                {l.subCategory && (
                  <span className="text-xs text-slate-500">{l.subCategory}</span>
                )}
                {l.publishedDateRaw && (
                  <span className="text-xs text-slate-500">{l.publishedDateRaw}</span>
                )}
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                  {target}
                </span>
                {l.pageCount != null && (
                  <span className="text-[10px] text-slate-500">{l.pageCount}頁</span>
                )}
                {l.pdfUrl ? (
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-mono font-bold text-amber-800">
                    PDF
                  </span>
                ) : (
                  <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-mono font-bold text-slate-700">
                    {isSlide ? "PPTX" : "HTML"}
                  </span>
                )}
              </div>
              <h3 className="mt-1 text-sm font-bold leading-snug text-slate-900 sm:text-base">
                {l.title}
              </h3>
              {link && failedOn ? (
                <div className="mt-2 text-sm">
                  <p>
                    このPDFは確認時に開けませんでした。
                    {l.title === "【PDF形式】" && "資料名も確認できていません。"}
                  </p>
                  <a
                    href={l.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1 font-semibold text-blue-800 underline"
                  >
                    厚労省の一覧で探す
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                  <details className="text-xs text-slate-600">
                    <summary className="min-h-[44px] cursor-pointer py-3">旧PDFの確認履歴</summary>
                    <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center underline">
                      旧PDF（{failedOn} 確認時に404）
                    </a>
                  </details>
                </div>
              ) : link && (
                <a
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex min-h-[44px] items-center gap-1 rounded-md bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  {action}（{host}）
                </a>
              )}
              {!sharedSource && !failedOn && <LeafletSource url={l.sourceUrl} />}
            </li>
          );
        })}
      </ul>
    </>
  );
}

function LeafletSource({ url }: { url: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="mb-2 inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold text-blue-800 underline"
    >
      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
      {url.startsWith("https://www.mhlw.go.jp/") ? "厚労省のリーフレット等一覧" : "出典一覧"}
    </a>
  );
}
