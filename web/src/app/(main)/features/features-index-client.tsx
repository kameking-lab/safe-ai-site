"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  Search,
} from "lucide-react";
import {
  FEATURE_PORTFOLIO,
  FEATURE_SEARCH_GROUP_LABELS,
} from "@/config/feature-portfolio";

type VisibleTier = 1 | 2 | 3;
type TierFilter = "all" | VisibleTier;

const TIER_FILTERS = [
  ["all", "すべて"],
  [1, "主な機能"],
  [2, "実務ツール"],
  [3, "自動化の例"],
] as const;

const VISIBLE_FEATURES = FEATURE_PORTFOLIO.filter(
  (feature) => feature.tier !== 4 && feature.searchable,
);

export function FeaturesIndexClient() {
  const [activeTier, setActiveTier] = useState<TierFilter>("all");
  const [query, setQuery] = useState("");
  const terms = query.normalize("NFKC").toLowerCase().trim().split(/\s+/);
  const filtered = VISIBLE_FEATURES.filter((feature) => {
    if (activeTier !== "all" && activeTier !== feature.tier) return false;
    const text = [
      feature.label,
      feature.userValue,
      FEATURE_SEARCH_GROUP_LABELS[feature.searchGroup],
      ...feature.keywords,
    ].join(" ").normalize("NFKC").toLowerCase();
    return terms.every((term) => text.includes(term));
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-10">
      <header>
        <h1 className="text-3xl font-black tracking-tight text-brand-secondary dark:text-white">全機能</h1>
        <p className="mt-2 text-portal-muted">
          朝礼を進める方は<Link className="font-bold underline" href="/quick">朝礼クイックアクセス</Link>へ。
          安全衛生の担当者は、作業や調べたい内容で機能を絞り込めます。
        </p>
        <label className="mt-5 block font-bold" htmlFor="feature-query">機能名・目的で絞り込む</label>
        <div className="mt-2 flex max-w-2xl items-center gap-3 rounded-xl border border-slate-400 px-4 focus-within:ring-2 focus-within:ring-emerald-600">
          <Search aria-hidden="true" size={20} />
          <input
            id="feature-query"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="例　KY、化学物質、点検"
            className="min-h-12 min-w-0 flex-1 bg-transparent text-base"
          />
        </div>
        <div role="group" aria-label="機能区分" className="mt-3 flex flex-wrap gap-2">
          {TIER_FILTERS.map(([tier, label]) => (
            <button
              key={tier}
              type="button"
              onClick={() => setActiveTier(tier)}
              aria-pressed={activeTier === tier}
              className="ui-press portal-button-secondary min-h-11 items-center aria-pressed:border-brand-primary aria-pressed:bg-portal-surface-emphasis"
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      <section aria-labelledby="feature-list-heading" className="mt-6">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2
              id="feature-list-heading"
              className="mt-1 text-2xl font-black text-brand-secondary dark:text-white"
            >
              機能一覧
            </h2>
          </div>
          <p role="status" className="text-sm font-bold text-portal-muted">
            {filtered.length}件を表示
          </p>
        </div>

        {filtered.length === 0 && (
          <div className="mt-4 rounded-xl border p-5">
            <p>該当する機能がありません。短い言葉に変えるか、区分を「すべて」にしてください。</p>
            <button
              type="button"
              className="mt-3 min-h-11 font-bold underline"
              onClick={() => {
                setActiveTier("all");
                setQuery("");
                document.getElementById("feature-query")?.focus();
              }}
            >
              絞り込みを解除
            </button>
          </div>
        )}
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((feature) => (
            <li
              key={feature.id}
              data-feature-tier={feature.tier}
              data-feature-role={feature.role}
              className="flex min-w-0 flex-col rounded-md border border-portal-border bg-portal-surface p-4 text-foreground [box-shadow:var(--shadow-xs)] [transition:border-color_160ms,box-shadow_160ms,transform_160ms] hover:border-[color-mix(in_srgb,var(--primary)_45%,var(--border))] hover:[box-shadow:var(--shadow-md)] hover:[transform:translateY(-2px)] sm:p-5"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="portal-status">
                  {FEATURE_SEARCH_GROUP_LABELS[feature.searchGroup]}
                </span>
                {feature.tier === 3 ? (
                  <span className="portal-status border-semantic-ai text-semantic-ai">
                    サンプル
                  </span>
                ) : null}
              </div>
              <h3 className="mt-3 text-lg font-black text-brand-secondary dark:text-white">
                {feature.label}
              </h3>
              <p className="mt-1 flex-1 text-sm leading-6 text-portal-muted">
                {feature.userValue}
              </p>
              {feature.id === "law-ai-chat" && (
                <p className="mt-1 text-xs text-portal-muted">回答の根拠は法令の原文で確認してください。</p>
              )}
              <Link
                href={feature.route}
                prefetch={false}
                aria-label={`${feature.label}の${feature.tier === 3 ? "サンプルを確認" : "機能を開く"}`}
                className="ui-press mt-4 inline-flex min-h-11 items-center gap-2 font-black text-brand-primary underline decoration-2 underline-offset-4"
              >
                {feature.tier === 3 ? "サンプルを確認" : "機能を開く"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-6 flex flex-wrap gap-2">
        <Link href="/search" className="ui-press portal-button-secondary">
          <Search className="h-4 w-4" aria-hidden="true" />
          サイト内検索
        </Link>
        <Link href="/automation-examples" className="ui-press portal-button-secondary">
          自動化の例
        </Link>
      </div>
          <nav
            aria-label="研修・実務ツール"
            className="mt-2 flex flex-wrap gap-x-4"
          >
            <Link
              href="/training/safety-seminars"
              className="inline-flex min-h-11 items-center text-sm font-black text-brand-primary underline underline-offset-4"
            >
              安全研修
            </Link>
            <Link
              href="/training/ai-seminars"
              className="inline-flex min-h-11 items-center text-sm font-black text-brand-primary underline underline-offset-4"
            >
              AI実務研修
            </Link>
            <Link
              href="/tools/construction-calculators"
              className="inline-flex min-h-11 items-center text-sm font-black text-brand-primary underline underline-offset-4"
            >
              建設計算ツール
            </Link>
            <Link
              href="/materials/safety-images"
              className="inline-flex min-h-11 items-center text-sm font-black text-brand-primary underline underline-offset-4"
            >
              現場安全看板
            </Link>
          </nav>
    </div>
  );
}
