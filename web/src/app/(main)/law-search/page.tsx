import type { Metadata } from "next";
import { LawSearchPanel } from "@/components/law-search-panel";
import { ogImageUrl } from "@/lib/og-url";
import Link from "next/link";

import { PageJsonLd } from "@/components/page-json-ld";
import { PageContainer } from "@/components/layout/page-container";
import {
  NoScriptLawSearch,
  safeArticleParam,
  safeLawParam,
} from "./law-search-noscript";
const _title = "安全衛生法令 条文検索（e-Gov正本確認付き）";
const _desc =
  "収録済みの安全衛生法令索引を、条番号・キーワード・法令名で検索できます。結果ごとの検証状態を確認し、判断前にe-Gov法令検索で現行条文と施行日を確認します。";

export const metadata: Metadata = {
  alternates: { canonical: "/law-search" },
  referrer: "no-referrer",
  title: _title,
  description: _desc,
  openGraph: {
    title: `${_title}`,
    description: _desc,
    images: [{ url: ogImageUrl(_title, _desc), width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    images: [ogImageUrl(_title, _desc)],
  },
};

type LawSearchPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function LawSearchPage({
  searchParams,
}: LawSearchPageProps) {
  const params = await searchParams;
  // 自由質問や現場情報をURLから入力欄へ復元しない。構造化値だけを扱う。
  const initialQuery = "";
  const initialArticleNumQuery = safeArticleParam(params.art);
  const initialSelectedLaw = safeLawParam(params.law);

  return (
    <>
      <PageJsonLd name="法令収録条文検索" description="サイトに収録した労働安全衛生法・関連政令・省令の条文索引を検索し、e-Gov正本へ案内します。" path="/law-search" />
      <PageContainer>
        <header className="pb-2 pt-4 sm:pt-6">
          <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">法令・条文を検索</h1>
        </header>
      </PageContainer>
      <noscript>
        <style>{`#law-search-js { display: none !important; }`}</style>
        <NoScriptLawSearch
          selectedLaw={initialSelectedLaw}
          articleNumber={initialArticleNumQuery}
        />
      </noscript>
      <div id="law-search-js">
        <LawSearchPanel
          initialQuery={initialQuery}
          initialArticleNumQuery={initialArticleNumQuery}
          initialSelectedLaw={initialSelectedLaw}
        />
      </div>
      <PageContainer>
        <section className="mx-auto my-6 max-w-3xl space-y-3 px-4 text-base leading-7 print:hidden">
          <h2 className="text-xl font-bold">同じ条番号が複数見つかったら</h2>
          <p>資料の引用元を見て、法律、政令、省令のどれを指しているかを先に確かめます。条番号を手掛かりに候補を開き、見出しと対象作業を照合します。</p>
          <p>社内資料に「安衛則」とだけある場合は「労働安全衛生規則」を探します。参照先が別の条や別表なら、その参照先まで読み、条件や例外を一緒に控えます。</p>
          <details>
            <summary className="min-h-11 cursor-pointer py-2 font-bold">検索に出ないときは対象外？</summary>
            <p>収録範囲や表記の違いで見つからない場合があります。正式な法令名でe-Govの原文を開き、判断する時点で適用される条文と附則を確認します。</p>
          </details>
        </section>
        <nav aria-label="法令検索の関連操作" className="mt-6 flex flex-wrap gap-x-5 gap-y-1">
          <a href="https://laws.e-gov.go.jp/" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-sm font-bold text-brand-primary underline underline-offset-4">e-Govで原文を開く</a>
          <Link href="/chatbot" prefetch={false} className="inline-flex min-h-11 items-center text-sm font-bold text-brand-primary underline underline-offset-4">条件を含めて質問する</Link>
          <Link href="/about/usage-notes" prefetch={false} className="inline-flex min-h-11 items-center text-sm font-bold text-brand-primary underline underline-offset-4">注意事項</Link>
        </nav>
      </PageContainer>
    </>
  );
}
