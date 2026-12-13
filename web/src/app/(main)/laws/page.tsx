import { ArticleComparisonLink } from "@/components/fatal-accidents/article-comparison";
import type { Metadata } from "next";
import { LawsPageClient } from "@/components/laws-page-client";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { ogImageUrl } from "@/lib/og-url";
import { withSiteOpenGraph, withSiteTwitter } from "@/lib/seo-metadata";
import { JsonLd, articleListSchema } from "@/components/json-ld";
import { PageJsonLd } from "@/components/page-json-ld";
import { SITE_URL } from "@/lib/seo-metadata";
import { lawRevisionCores } from "@/data/mock/law-revisions";
import { HOME_FEATURED_LAW_REFORM } from "@/lib/home/effect-first-data";
import { UsageNotesLink } from "@/components/usage-notes-link";
import { lawRevisionHeadline } from "@/lib/laws/revision-presentation";

const _title = "労働安全衛生関係法令の改正情報";
const _desc =
  "法令名や法令番号、施行年・公布年で改正情報を絞り込み、詳細からe-Govの現行法令を確認できます。";

export const metadata: Metadata = {
  alternates: { canonical: "/laws" },
  title: _title,
  description: _desc,
  openGraph: withSiteOpenGraph("/laws", {
    title: _title,
    description: _desc,
    images: [{ url: ogImageUrl(_title, _desc), width: 1200, height: 630 }],
  }),
  twitter: withSiteTwitter({
    images: [ogImageUrl(_title, _desc)],
  }),
};

// ISR: 施行カウントダウン（結論カードの残日数）を日次で再計算
export const revalidate = 86400;

export default function LawsPage() {
  const [officialTitle, lawNumber] = HOME_FEATURED_LAW_REFORM.officialTitle.split(/[（）]/);
  const lawSchema = articleListSchema(
    lawRevisionCores.map((r) => ({
      headline: lawRevisionHeadline(r),
      datePublished: r.publishedAt,
      url: r.source_url ?? `${SITE_URL}/laws`,
      description: r.summary,
    }))
  );

  return (
    <>
      <PageJsonLd name={_title} description={_desc} path="/laws" />
      <JsonLd schema={lawSchema} />
      <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
        <header>
          <h1 className="mt-1 text-3xl font-black leading-tight tracking-tight text-slate-950 sm:text-4xl">
            法改正
          </h1>
        </header>
      </div>
      {/* C-1: 一覧の初期データは server で確定して渡す（クライアントの
          データ静的importを排除しつつ SSR HTML に全件を含める）。
          Suspense で包むと client モジュールの非同期ロードで境界がサスペンドし、
          静的HTMLに「フォールバック先行→$RCスワップ」が焼き込まれて LCP が
          スワップ完了まで遅延するため、本文は静的シェルに含める。 */}
      <div
        id="law-revisions"
        className="mx-auto max-w-7xl scroll-mt-24 px-4 pt-3 sm:px-6 lg:px-8"
      >
        <article
          id={HOME_FEATURED_LAW_REFORM.id}
          data-primary-result="true"
          className="scroll-mt-24 rounded-3xl border-2 border-violet-900 bg-violet-50 p-4 shadow-[6px_6px_0_#4c1d95] sm:p-7"
        >
          <h2 className="text-xl font-black">産業医の退任報告</h2>
          <div className="mt-2 flex flex-wrap items-baseline gap-2">
            <span className="text-xs font-black text-violet-800">施行日</span>
            <time dateTime={HOME_FEATURED_LAW_REFORM.effectiveAt} className="text-2xl font-black tabular-nums">
              {HOME_FEATURED_LAW_REFORM.effectiveAt}
            </time>
            <span data-status-badge className="rounded-full bg-amber-300 px-3 py-1 text-xs font-black text-slate-950">
              {HOME_FEATURED_LAW_REFORM.status}
            </span>
          </div>
          <dl data-compact-text className="mt-2 grid grid-cols-[auto_1fr] gap-x-1.5 gap-y-1 text-[11px] sm:text-sm">
            <dt className="font-bold">対象</dt><dd>{HOME_FEATURED_LAW_REFORM.target}</dd>
            <dt className="font-bold">対応</dt><dd>{HOME_FEATURED_LAW_REFORM.action}</dd>
          </dl>
          <details className="group mt-2 border-t border-violet-200">
            <summary className="ui-press flex min-h-11 cursor-pointer items-center justify-between gap-2 text-sm font-semibold">
              改正の詳細
              <ChevronDown aria-hidden="true" className="h-4 w-4 group-open:rotate-180 motion-safe:transition-transform" />
            </summary>
            <div className="ui-reveal space-y-1 group-not-open:[animation-name:none]">
              <p className="text-sm font-semibold">{officialTitle}</p>
              <p className="text-sm">{lawNumber}</p>
              <p className="text-xs text-slate-600">一次資料確認日 {HOME_FEATURED_LAW_REFORM.checkedAt} JST</p>
            </div>
          </details>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
            <a
              href={HOME_FEATURED_LAW_REFORM.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-primary-action="true"
              className="inline-flex min-h-11 items-center rounded-xl bg-violet-900 px-4 font-black text-white ui-press"
            >
              公式原文
            </a>
          </div>
        </article>
      </div>
      <div>
        <LawsPageClient initialRevisions={lawRevisionCores} showHeader={false} />
      </div>
      <nav aria-label="法改正の関連操作" className="mx-auto flex max-w-7xl flex-wrap gap-x-5 gap-y-1 px-4 pb-8 sm:px-6 lg:px-8">
        <Link href="/law-search" prefetch={false} className="inline-flex min-h-11 items-center text-sm font-bold text-brand-primary underline underline-offset-4 ui-press">条文を検索</Link>
        <ArticleComparisonLink href="/law-navi#accident-provisions" className="inline-flex min-h-11 items-center text-sm font-bold text-brand-primary underline underline-offset-4 ui-press">事故の型から安衛則と死亡災害事例を探す</ArticleComparisonLink>
        <Link href="/chatbot" prefetch={false} className="inline-flex min-h-11 items-center text-sm font-bold text-brand-primary underline underline-offset-4 ui-press">法令について質問</Link>
        <Link href="/laws/glossary" className="inline-flex min-h-11 items-center text-sm font-bold text-brand-primary underline underline-offset-4 ui-press">法令用語集</Link>
        <a href="https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/koyou_roudou/roudoukijun/anzen/index.html" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-sm font-bold text-brand-primary underline underline-offset-4 ui-press">厚生労働省「安全・衛生」</a>
        <UsageNotesLink className="ui-press text-brand-primary" />
      </nav>
    </>
  );
}
