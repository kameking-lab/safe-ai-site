"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  Search,
} from "lucide-react";
import {
  FEATURE_PORTFOLIO,
  FEATURE_SEARCH_GROUP_LABELS,
  FEATURE_STATUS_LABELS,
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
  const filtered = useMemo(
    () =>
      activeTier === "all"
        ? VISIBLE_FEATURES
        : VISIBLE_FEATURES.filter((feature) => feature.tier === activeTier),
    [activeTier],
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-10">
      <header>
        <h1 className="text-3xl font-black tracking-tight text-brand-secondary dark:text-white">全機能</h1>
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
              利用できる入口
            </h2>
          </div>
          <p role="status" className="text-sm font-bold text-portal-muted">
            {filtered.length}件を表示
          </p>
        </div>

        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((feature) => (
            <li
              key={feature.id}
              data-feature-tier={feature.tier}
              data-feature-role={feature.role}
              className="portal-feature-tile flex min-w-0 flex-col"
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
              <div className="mt-3 flex items-center justify-between gap-3 text-xs text-portal-muted">
                <span>{FEATURE_STATUS_LABELS[feature.operationalStatus]}</span>
                <span>{feature.indexability === "index" ? "公開ページ" : "制限あり"}</span>
              </div>
              <Link
                href={feature.route}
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
