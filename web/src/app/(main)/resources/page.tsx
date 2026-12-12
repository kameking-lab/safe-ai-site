import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Library, AlertTriangle } from "lucide-react";
import { ResourcesClient } from "@/components/resources-client";
import { PageContainer } from "@/components/layout";
import { LegalDocBadgeLegend } from "@/components/LegalDocBadge";
import { verifiedMhlwNotices as mhlwNotices } from "@/data/public-mhlw-notices";
import { mhlwLeaflets } from "@/data/mhlw-leaflets";

import { PageJsonLd } from "@/components/page-json-ld";
import { ogImageUrl } from "@/lib/og-url";
const TITLE = "厚労省の資料を探す｜確認済み通達等・リーフレット索引";
const DESCRIPTION =
  `原文と照合した通達等${mhlwNotices.length}件と、リーフレットの索引${mhlwLeaflets.length}件を掲載。文書の種類を選び、件名やキーワードから資料を探せます。`;

export const metadata: Metadata = {
  alternates: { canonical: "/resources" },
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    locale: "ja_JP",
    siteName: "安全AIポータル",
    url: "https://www.anzen-ai-portal.jp/resources",
    images: [{ url: ogImageUrl(TITLE, DESCRIPTION), width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: [ogImageUrl(TITLE, DESCRIPTION)],
  },
};

export default function ResourcesPage() {
  const counts = {
    notice: mhlwNotices.filter((n) => n.docType === "通達").length,
    kokuji: mhlwNotices.filter((n) => n.docType === "告示").length,
    shishin: mhlwNotices.filter((n) => n.docType === "指針").length,
    leaflet: mhlwLeaflets.length,
  };
  const total = counts.notice + counts.kokuji + counts.shishin + counts.leaflet;

  return (
    <PageContainer width="wide">
      {/* SEO: WebPage + BreadcrumbList */}
      <PageJsonLd name={TITLE} description={DESCRIPTION} path="/resources" />
      <div className="mb-4">
        <Link
          href="/laws"
          className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2 py-1 text-sm text-slate-600 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          法改正を見る
        </Link>
      </div>

      <header className="mb-6">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-emerald-700">
          <Library className="h-4 w-4" aria-hidden="true" />
          厚労省の資料を探す
        </div>
        <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
          確認済み通達等・リーフレット索引 {total.toLocaleString()}件
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-700 sm:text-base">
          通達・告示・指針は原文と照合した文書だけを掲載しています。配布資料を探すときは「リーフレット」を選んでください。
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
          <Stat label="通達" value={counts.notice} color="bg-blue-50 text-blue-900 border-blue-200" />
          <Stat label="告示" value={counts.kokuji} color="bg-amber-50 text-amber-900 border-amber-200" />
          <Stat label="指針" value={counts.shishin} color="bg-emerald-50 text-emerald-900 border-emerald-200" />
          <Stat label="リーフレット" value={counts.leaflet} color="bg-rose-50 text-rose-900 border-rose-200" />
        </div>
        <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <AlertTriangle className="mr-1 inline h-3.5 w-3.5 align-[-2px]" aria-hidden="true" />
          発出日の表示だけでは改廃の有無は分かりません。実務に使う前に、掲載先で文書番号と発出日を照合し、後継文書を確認してください。リーフレットだけで法的義務を判断しないでください。
        </div>
        <LegalDocBadgeLegend />
      </header>

      <ResourcesClient notices={mhlwNotices} leaflets={mhlwLeaflets} />

      <section className="mx-auto my-6 max-w-3xl space-y-3 px-4 text-base leading-7 print:hidden">
        <h2 className="text-xl font-bold">配布資料と判断の根拠を探し分ける</h2>
        <p>朝礼で図を見せたいときはリーフレットから、社内手順の根拠を確認したいときは関係する通達や告示の原文から調べます。</p>
        <p>例えば新しい保護具を導入するなら、配布用の図が実物と合うかを確認します。選定の根拠を残す資料には、発出元、文書番号、該当箇所と対象作業を控えます。</p>
        <details>
          <summary className="min-h-11 cursor-pointer py-2 font-bold">同じ名前の資料が複数ある場合は？</summary>
          <p>表紙の日付と改訂履歴、別添の有無を発行元で確認します。旧版を引用している社内資料があれば、変更箇所を照合してから差し替えます。</p>
        </details>
      </section>
      <section aria-label="関連リソース" className="mt-10 border-t border-slate-200 pt-6">
        <h2 className="mb-3 text-base font-bold text-slate-900">関連する公式資料・検索</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          <li>
            <Link
              href="/resources/mlit"
              className="block min-h-[64px] rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900 hover:bg-emerald-100"
            >
              国交省・建災防 安全資料DB
              <span className="mt-0.5 block text-[11px] font-normal text-emerald-700">
                建設工事・道路・鉄道などの分野や所管から、公式ページとPDFを探す
              </span>
            </Link>
          </li>
          <li>
            <Link
              href="/circulars"
              className="block min-h-[64px] rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm font-semibold text-sky-900 hover:bg-sky-100"
            >
              厚労省通達・告示・指針 一覧
              <span className="mt-0.5 block text-[11px] font-normal text-sky-700">
                文書番号で探す。未掲載の文書は厚労省の検索へ
              </span>
            </Link>
          </li>
          <li>
            <Link
              href="/laws"
              className="block min-h-[64px] rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900 hover:bg-amber-100"
            >
              法改正
              <span className="mt-0.5 block text-[11px] font-normal text-amber-700">
                施行日と対象者を確認する
              </span>
            </Link>
          </li>
          <li>
            <Link
              href="/law-search"
              className="block min-h-[64px] rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm font-semibold text-violet-900 hover:bg-violet-100"
            >
              法令・条文を検索
              <span className="mt-0.5 block text-[11px] font-normal text-violet-700">
                キーワードや条番号からe-Govの原文を開く
              </span>
            </Link>
          </li>
        </ul>
      </section>
    </PageContainer>
  );
}

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className={`flex items-baseline justify-between rounded-lg border px-3 py-2 ${color}`}>
      <span className="font-semibold">{label}</span>
      <span className="font-mono text-lg font-bold">{value.toLocaleString()}</span>
    </div>
  );
}
