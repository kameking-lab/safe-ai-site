import type { Metadata } from "next";
import Link from "next/link";
import { PageJsonLd } from "@/components/page-json-ld";
import { isPublicRouteAvailable } from "@/lib/public-content-policy";
import { withSiteAlternates, withSiteOpenGraph, withSiteTwitter } from "@/lib/seo-metadata";

const path = "/site-map";
const title = "サイトマップ｜目的から探す";
const description = "朝礼の準備、法令の確認、災害事例の調査、安全教育、化学物質の管理など、現場でやりたいことから主要ページを探せます。";

export const metadata: Metadata = {
  title, description,
  alternates: withSiteAlternates(path),
  openGraph: withSiteOpenGraph(path, { title, description }),
  twitter: withSiteTwitter({ title, description }),
};

const groups = [
  ["朝礼・KYを準備する", [
    ["/risk", "今日の安全"], ["/morning-briefing", "朝礼の準備"],
    ["/ky", "危険予知活動（KY）"], ["/ky-examples", "KYの学習例（架空・未監修）"],
    ["/training/visual-ky", "イラストで危険予知訓練"],
  ]],
  ["法令と通達を調べる", [
    ["/laws", "法改正一覧"], ["/law-navi", "分野から条文を探す"],
    ["/law-search", "条番号・キーワードで検索"], ["/circulars", "通達一覧"],
    ["/law-hierarchy", "法令の体系図"],
  ]],
  ["災害事例を調べる", [
    ["/accident-news", "国内の死亡事故速報"], ["/fatal-accidents", "死亡事故データベース"],
    ["/accidents-analytics", "労働災害の分析"], ["/whats-new", "事故・法改正の新着情報"],
  ]],
  ["安全教育の資料を探す", [
    ["/training/safety-seminars", "安全研修ライブラリ"], ["/education-certification", "教育・資格の案内"],
    ["/materials/safety-images", "現場安全看板"], ["/guides", "現場の安全ガイド"], ["/glossary", "安全用語集"],
  ]],
  ["現場の作業と記録を支援する", [
    ["/chemical-database", "化学物質データベース"], ["/chemical-ra", "化学物質のリスクアセスメント"],
    ["/tools/construction-calculators", "建設計算ツール"], ["/site-records", "現場の記録様式"],
    ["/features", "機能一覧"],
  ]],
  ["情報の出典・運営方針を確認する", [
    ["/about", "サイトについて"], ["/about/data-sources", "データの出典"],
    ["/about/quality", "情報品質"], ["/terms", "利用規約"], ["/privacy", "プライバシー"],
    ["/contact", "お問い合わせ"],
  ]],
] as const;

export default function SiteMapPage() {
  return (
    <div className="mx-auto max-w-6xl pb-12">
      <PageJsonLd name="サイトマップ" description={description} path={path} />
      <div className="px-4 sm:px-6">
        <h1 className="text-2xl font-bold">サイトマップ</h1>
        <p className="mt-2">目的から主要ページを選べます。用語や資料名がわかる場合は
          <Link href="/search" prefetch={false} className="inline-flex min-h-11 items-center px-1 font-bold text-brand-primary underline underline-offset-4">サイト内検索</Link>
          をご利用ください。
        </p>
        <nav aria-label="目的から探す" className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map(([heading, entries]) => {
            const links = entries.filter(([href]) => isPublicRouteAvailable(href));
            if (!links.length) return null;
            return (
              <section key={heading} className="rounded-xl border border-portal-border bg-portal-surface p-4">
                <h2 className="mb-2 font-bold">{heading}</h2>
                <ul className="divide-y divide-portal-border">
                  {links.map(([href, label]) => (
                    <li key={href}>
                      <Link href={href} prefetch={false} className="flex min-h-11 items-center justify-between gap-2 rounded px-1 py-2 text-sm font-medium text-brand-primary hover:underline focus-visible:ring-2">
                        {label}<span aria-hidden="true">→</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
