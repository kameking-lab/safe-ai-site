"use client";

import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  Search,
} from "lucide-react";
import {
  getSearchablePortfolioFeatures,
  FEATURE_SEARCH_GROUP_LABELS,
} from "@/config/feature-portfolio";
import { FEATURE_SHORTCUTS, type FeatureShortcut } from "@/config/feature-shortcuts";

type VisibleTier = 1 | 2 | 3;
type TierFilter = "all" | VisibleTier;

const TIER_FILTERS = [
  ["all", "すべて"],
  [1, "主な機能"],
  [2, "実務ツール"],
  [3, PUBLIC_COMMERCE_PAUSED ? "サンプル" : "自動化の例"],
] as const;

const VISIBLE_FEATURES = getSearchablePortfolioFeatures();

export function FeaturesIndexClient() {
  const [activeTier, setActiveTier] = useState<TierFilter>("all");
  const [query, setQuery] = useState("");
  const terms = query.normalize("NFKC").toLowerCase().trim().split(/\s+/);
  function matches(feature: FeatureShortcut) {
    const text = [
      feature.label,
      feature.userValue,
      FEATURE_SEARCH_GROUP_LABELS[feature.searchGroup],
      ...feature.keywords,
    ].join(" ").normalize("NFKC").toLowerCase();
    return terms.every((term) => text.includes(term));
  }
  const filtered = VISIBLE_FEATURES.filter(
    (feature) => (activeTier === "all" || activeTier === feature.tier) && matches(feature),
  );
  const shortcuts = activeTier === "all" || activeTier === 2 ? FEATURE_SHORTCUTS.filter(matches) : [];
  const resultCount = filtered.length + shortcuts.length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-10">
      <header>
        <h1 className="text-3xl font-black tracking-tight text-brand-secondary dark:text-white">全機能</h1>
        <p className="mt-2 text-portal-muted">
          作業や目的で探せます。「研修 スライド」のように空白で区切ると、両方の言葉を含む機能に絞れます。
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
              className="ui-press portal-button-secondary min-h-11 items-center aria-pressed:underline underline-offset-4 decoration-2 aria-pressed:border-brand-primary aria-pressed:bg-portal-surface-emphasis"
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
            {resultCount}件を表示
          </p>
        </div>

        {shortcuts.length > 0 && (
          <nav aria-label="研修・実務ツール" className="mt-3 flex flex-wrap gap-2">
            {shortcuts.map(({ route, label }) => (
              <Link
                key={route}
                href={route}
                prefetch={false}
                className="ui-press inline-flex min-h-11 items-center gap-1 pr-2 text-sm font-bold text-brand-primary underline underline-offset-4"
              >
                {label}
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            ))}
          </nav>
        )}
        {resultCount === 0 && (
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
                <span className={feature.tier === 3 ? "portal-status border-semantic-ai text-semantic-ai" : "portal-status"}>
                  {FEATURE_SEARCH_GROUP_LABELS[feature.searchGroup]}
                </span>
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
        {!PUBLIC_COMMERCE_PAUSED && (
          <Link href="/automation-examples" className="ui-press portal-button-secondary">
            自動化の例
          </Link>
        )}
      </div>
    </div>
  );
}
