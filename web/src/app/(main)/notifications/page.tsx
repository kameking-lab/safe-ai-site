import type { Metadata } from "next";
import Link from "next/link";
import { Bell, Rss } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { PageContainer } from "@/components/layout";
import { PageJsonLd } from "@/components/page-json-ld";
import { ogImageUrl } from "@/lib/og-url";

const _title = "RSS購読とサイネージの通知";
const _desc = "安全情報のRSSフィードと、サイネージのOS通知の使い方を紹介します。このページではメールとWeb Pushの新規登録はできません。";

export const metadata: Metadata = {
  alternates: { canonical: "/notifications" },
  robots: { index: false, follow: true },
  title: _title,
  description: _desc,
  openGraph: {
    title: _title,
    description: _desc,
    images: [{ url: ogImageUrl(_title, _desc), width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: _title,
    description: _desc,
    images: [ogImageUrl(_title, _desc)],
  },
};

const FEEDS = [
  { href: "/feed/news.xml", label: "新着情報（法改正・事故速報・通達・報道）" },
  { href: "/feed/law-revisions.xml", label: "法改正のみ" },
  { href: "/feed/weather-alerts.xml", label: "気象警報" },
  { href: "/feed/serious-cases.xml", label: "重大災害事例" },
] as const;

export default function NotificationsPage() {
  return (
    <PageContainer width="wide" paddingY="tight">
      <PageJsonLd name={_title} description={_desc} path="/notifications" />
      <PageHeader
        title={_title}
        description={_desc}
        icon={Bell}
        iconColor="blue"
        mascotVariant="weather-look"
      />
      <section className="mt-6 rounded-2xl border border-orange-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-3 flex items-center gap-2">
          <Rss className="h-5 w-5 text-orange-600" aria-hidden="true" />
          <h2 className="text-sm font-bold text-slate-800">RSSで購読する</h2>
        </div>
        <p className="mb-3 text-sm leading-6 text-slate-700">
          読みたい項目のリンク先をコピーし、お使いのRSSリーダーに追加してください。
          購読をやめるときは、同じリーダーからそのフィードを削除します。
        </p>
        <ul className="space-y-1.5">
          {FEEDS.map((feed) => (
            <li key={feed.href}>
              <a href={feed.href} className="inline-flex min-h-[44px] items-center gap-2 text-xs font-semibold text-orange-700 underline">
                <Rss className="h-3.5 w-3.5" aria-hidden="true" />{feed.label}
              </a>
            </li>
          ))}
        </ul>
      </section>
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-sm font-bold text-slate-800">サイネージで気象警報の更新を確認する</h2>
        <p className="mt-2 text-sm leading-6 text-slate-700">
          対応ブラウザでサイネージを開き、地点を選んで「OS通知」をオンにし、ブラウザの通知を許可してください。
          サイネージの表示中に、選んだ地点で新たに加わった警報・注意報が通知の対象になります。
        </p>
        <Link href="/signage" className="inline-flex min-h-[44px] items-center text-sm font-semibold text-sky-800 underline">
          サイネージを開く
        </Link>
      </section>
    </PageContainer>
  );
}
