"use client";

import { useMemo, useState } from "react";
import { Search, ExternalLink, FileText, Building2, Filter, X } from "lucide-react";
import {
  mlitResources,
  MLIT_CATEGORIES,
  MLIT_LINKS_CHECKED_ON,
  MLIT_PDF_INDEX_TITLES,
  unavailableTrafficPlan,
  type MlitCategory,
  type MlitResource,
} from "@/data/mlit-resources";

const CATEGORY_DESCRIPTIONS: Record<MlitCategory, string> = {
  ドローン: "無人航空機の飛行ガイドライン・通達・事故報告。",
  建設工事: "建設業法令遵守・安全衛生マネジメント・リスクアセスメント。",
  道路: "生活道路の安全対策・ゾーン30プラス・事故防止の支援事業。",
  鉄道: "鉄軌道・索道の輸送安全・事故事例・テロ対策。",
  港湾: "港湾保安・PSカード・サイバーセキュリティ・気候変動適応。",
  航空: "航空運送・空港安全関連の通達。",
  物流: "トラック・倉庫・荷役の安全。",
  災害対応: "TEC-FORCE・タイムライン・地震/水害対応。",
  ICT: "i-Construction・ICT施工・労災防止データベース。",
  環境労働: "メンタルヘルス・化学物質管理・予防安全。",
};

function normalize(value: string) {
  return value.normalize("NFKC").toLowerCase();
}

function matches(r: MlitResource, terms: string[]) {
  if (!terms.length) return true;
  const text = [
    r.title, r.publisher, r.bureau, r.category, r.subcategory,
    ...r.targetAudience, ...r.relatedLaws, ...r.keywords,
  ].map((field) => normalize(field).replace(/\s+/g, "")).join(" ");
  return terms.every((term) => text.includes(term));
}

const bureaus = Array.from(new Set(mlitResources.map((r) => r.bureau))).sort();
const pageTitles = new Map(mlitResources.filter((r) => !r.pdfUrl).map((r) => [r.sourceUrl, r.title]));

function ResourceDetails({ resource }: { resource: MlitResource }) {
  return (
    <div className="space-y-1 text-xs leading-5 text-slate-600">
      <p>
        <span className="font-semibold text-sky-800">{resource.category}</span>
        {" ・ "}{resource.subcategory}
        {resource.dateNote && <span className="ml-2 inline-block">{resource.dateNote}</span>}
      </p>
      <p>対象：{resource.targetAudience.join("・")}</p>
      {resource.relatedLaws.length > 0 && <p>関連法令：{resource.relatedLaws.join("・")}</p>}
      <p className="flex flex-wrap gap-x-2 text-slate-500">
        {resource.keywords.map((keyword) => <span key={keyword}>#{keyword}</span>)}
      </p>
    </div>
  );
}

function SourceGroup({ resources }: { resources: MlitResource[] }) {
  const { publisher, bureau, sourceUrl } = resources[0];
  const page = resources.find((r) => !r.pdfUrl);
  const pdfs = resources.filter((r) => r.pdfUrl);
  // PDFだけが検索に一致した場合も、掲載元の名前を表示する。
  const title = pageTitles.get(sourceUrl) ?? MLIT_PDF_INDEX_TITLES[sourceUrl];
  return (
    <li className={`min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm ${pdfs.length > 1 ? "md:col-span-2" : ""}`}>
      <p className="text-xs text-slate-600">{publisher}（{bureau}）</p>
      <h2>
        <a
          href={sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-2 py-2 font-semibold text-sky-800 underline underline-offset-4 hover:text-sky-950"
        >
          <span><span className="text-xs">公式ページ</span>　{title}</span>
          <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
        </a>
      </h2>
      {page && <ResourceDetails resource={page} />}
      {pdfs.length > 0 && (
        <ul className={`mt-2 grid gap-3 ${pdfs.length > 1 ? "md:grid-cols-2" : ""}`}>
          {pdfs.map((r) => (
            <li key={r.id} className="rounded-lg bg-slate-50 px-3 pb-3">
              <h3>
                <a
                  href={r.pdfUrl!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 py-2 text-sm font-semibold text-slate-900 underline underline-offset-4 hover:text-sky-800"
                >
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs text-rose-700">
                    <FileText className="h-4 w-4" aria-hidden="true" />PDF
                  </span>
                  {r.title}
                </a>
              </h3>
              <ResourceDetails resource={r} />
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

export function MlitResourcesClient() {
  const [activeCategory, setActiveCategory] = useState<MlitCategory | "ALL">("ALL");
  const [query, setQuery] = useState("");
  const [pdfOnly, setPdfOnly] = useState(false);
  const [bureauFilter, setBureauFilter] = useState("ALL");

  const candidates = useMemo(() => {
    const terms = normalize(query).split(/\s+/).filter(Boolean);
    return mlitResources.filter((r) =>
      (!pdfOnly || r.pdfUrl) &&
      (bureauFilter === "ALL" || r.bureau === bureauFilter) &&
      matches(r, terms),
    );
  }, [pdfOnly, bureauFilter, query]);

  const filtered = candidates.filter((r) => activeCategory === "ALL" || r.category === activeCategory);
  const groups = new Map<string, MlitResource[]>();
  for (const resource of filtered) {
    const group = groups.get(resource.sourceUrl);
    if (group) group.push(resource);
    else groups.set(resource.sourceUrl, [resource]);
  }

  const hasFilters =
    query !== "" || activeCategory !== "ALL" || pdfOnly || bureauFilter !== "ALL";

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 md:py-10">
      <header className="mb-6 md:mb-8">
        <p className="mb-2 inline-flex items-center gap-2 rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700 ring-1 ring-sky-200">
          <Building2 className="h-3.5 w-3.5" />
          国土交通省・建設業労働災害防止協会
        </p>
        <h1 className="text-2xl font-bold text-slate-900 md:text-3xl">
          国交省・建災防 安全資料DB
        </h1>
        <p className="mt-2 text-sm text-slate-600 md:text-base">
          安全資料{mlitResources.length}件を掲載元ごとにまとめています。ほかの資料や改訂情報を探すときは「公式ページ」、本文を直接読むときは「PDF」の付いた資料名を選んでください。
        </p>
      </header>

      {/* 検索 + フィルタ */}
      <div className="mb-4 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-[2fr_1fr_auto] md:items-center">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            aria-label="安全資料を検索"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="資料名・対象者・関連法令など"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
          />
        </div>
        <select
          aria-label="所管"
          value={bureauFilter}
          onChange={(e) => setBureauFilter(e.target.value)}
          className="min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
        >
          <option value="ALL">すべての所管</option>
          {bureaus.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
        <label className="flex cursor-pointer items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700 ring-1 ring-slate-200">
          <input
            type="checkbox"
            checked={pdfOnly}
            onChange={(e) => setPdfOnly(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300"
          />
          PDFのみ
        </label>
      </div>

      {/* カテゴリタブ */}
      <div className="mb-4 flex flex-wrap gap-2">
        <button
          type="button"
          aria-pressed={activeCategory === "ALL"}
          onClick={() => setActiveCategory("ALL")}
          className={`rounded-full px-3 py-1.5 text-xs font-semibold transition md:text-sm ${
            activeCategory === "ALL"
              ? "bg-sky-600 text-white shadow"
              : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
          }`}
        >
          すべて
          <span className="ml-1.5 rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-normal">
            {candidates.length}
          </span>
        </button>
        {MLIT_CATEGORIES.map((c) => {
          const count = candidates.filter((r) => r.category === c).length;
          const active = activeCategory === c;
          return (
            <button
              key={c}
              type="button"
              onClick={() => setActiveCategory(c)}
              aria-pressed={active}
              disabled={count === 0 && !active}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition md:text-sm ${
                active
                  ? "bg-sky-600 text-white shadow"
                  : count === 0
                    ? "cursor-not-allowed bg-slate-50 text-slate-400 ring-1 ring-slate-200"
                    : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
              }`}
            >
              {c}
              <span
                className={`ml-1.5 rounded px-1.5 py-0.5 text-[10px] font-normal ${
                  active ? "bg-white/20" : "bg-slate-100 text-slate-500"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* カテゴリ説明 */}
      {activeCategory !== "ALL" && (
        <div className="mb-4 rounded-lg border border-sky-100 bg-sky-50 px-4 py-2 text-xs text-sky-800 md:text-sm">
          <span className="font-semibold">{activeCategory}：</span>
          {CATEGORY_DESCRIPTIONS[activeCategory]}
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm text-slate-600">
        <Filter className="h-4 w-4" aria-hidden="true" />
        <span role="status">資料{filtered.length}件（掲載先{groups.size}件）</span>
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setActiveCategory("ALL");
              setPdfOnly(false);
              setBureauFilter("ALL");
            }}
            className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200"
          >
            <X className="h-3 w-3" /> リセット
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600">
          条件に合う資料が見つかりませんでした。検索語を減らすか、絞り込みを解除してください。
        </div>
      ) : (
        <ul aria-label="安全資料の検索結果" className="grid gap-3 md:grid-cols-2">
          {Array.from(groups, ([url, resources]) => (
            <SourceGroup key={url} resources={resources} />
          ))}
        </ul>
      )}

      <footer className="mt-6 border-t border-slate-200 pt-4 text-sm leading-relaxed text-slate-600">
        <p>リンク先の確認日：{MLIT_LINKS_CHECKED_ON}。同じURLで資料が更新されることがあります。引用前に原文の版や日付をご確認ください。</p>
        <details className="mt-2">
          <summary className="min-h-11 cursor-pointer py-2 font-semibold">交通安全計画のリンク確認履歴</summary>
          <p>
            {unavailableTrafficPlan.checkedOn}に
            <a href={unavailableTrafficPlan.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-sky-800 underline">
              旧掲載先（404）
            </a>
            を開けなかったため、検索結果から除外しました。交通安全計画を探すときは、発行元と対象年度を指定して検索してください。
          </p>
        </details>
      </footer>
    </div>
  );
}
