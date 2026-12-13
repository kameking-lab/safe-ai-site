import { WorkedExample } from "../_components/worked-example";
import type { Metadata } from "next";
import Link from "next/link";
import { verifiedMhlwNotices as mhlwNotices } from "@/data/public-mhlw-notices";
import { PageContainer } from "@/components/layout";
import { LawHubNav } from "@/components/law-hub-nav";
import { ogImageUrl } from "@/lib/og-url";
import { CircularsHeader } from "./CircularsI18n";
import { CircularsFilterableList } from "./CircularsFilterableList";
import { CourtPrecedentsList } from "@/components/circulars/court-precedents-list";
import { SITE_STATS } from "@/data/site-stats";

import { PageJsonLd } from "@/components/page-json-ld";

const title = "厚労省通達・告示・指針 一覧";
const description =
  `このサイトで原文を確認した通達等${mhlwNotices.length}件を、件名・文書番号・発出年で探せます。未掲載の文書を厚生労働省のデータベースで探す方法も紹介します。`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/circulars" },
  openGraph: {
    title,
    description,
    images: [{ url: ogImageUrl(title, description), width: 1200, height: 630 }],
  },
};

export default function CircularsIndexPage() {
  // P1-I: 全件をクライアントへ渡し、キーワード+期間+種別フィルタで絞り込み。
  // 並び順は新→旧。
  const sorted = [...mhlwNotices].sort((a, b) =>
    (b.issuedDate ?? "").localeCompare(a.issuedDate ?? "")
  );

  return (
    <PageContainer width="wide">
      <PageJsonLd name={title} description={description} path="/circulars" />
      <CircularsHeader count={sorted.length} />
      <CircularsFilterableList all={sorted}>
        <aside className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-800">
          <h2 className="font-bold">一覧にない文書を探すには</h2>
          <p>厚生労働省のサイトで、通知は「通知検索」、告示は「法令検索」を選びます。最近の文書は「登載準備中」の欄も確認してください。</p>
          <a
            href="https://www.mhlw.go.jp/hourei/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2"
          >
            厚生労働省 法令等データベースサービス（別タブ）
          </a>
          <p className="text-xs text-slate-600">検索方法の確認日 2026-12-12</p>
        </aside>
      </CircularsFilterableList>

      <WorkedExample
        title="似た件名の通達を区別する"
        example="同じテーマの文書が並んだら、発出日と文書番号を対にして控えます。本文の宛先、対象作業、別添を読み、後から出た文書でどの箇所が変更されたかを原文で追います。"
        question="新しい文書だけ読めばよい？"
        answer="一部改正の通知では、変更した部分しか書かれていない場合があります。元の文書と変更箇所を並べ、自社の作業に関係する記述が残っているかを確認します。"
      />
      <CourtPrecedentsList precedents={[]} />

      <LawHubNav current="circulars" />

      <section aria-label="関連資料" className="mt-8 border-t border-slate-200 pt-6">
        <h2 className="mb-3 text-base font-bold text-slate-900">関連資料</h2>
        <div className="grid gap-3 sm:grid-cols-1">
          <Link href="/resources" className="block min-h-[64px] rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm font-semibold text-violet-900 hover:bg-violet-100">
            確認済み通達等・リーフレット索引
            <span className="mt-0.5 block text-[11px] font-normal text-violet-700">配布用の資料も探す（計 {SITE_STATS.mhlwResourcesTotalCount}件）</span>
          </Link>
        </div>
      </section>
    </PageContainer>
  );
}
