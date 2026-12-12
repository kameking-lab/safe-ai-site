import type { Metadata } from "next";
import { Mail, Shield, Bell, TrendingUp, Heart } from "lucide-react";
import { ogImageUrl } from "@/lib/og-url";
import { NewsletterPanel } from "./newsletter-panel";
import { PageContainer } from "@/components/layout";

import { PageJsonLd } from "@/components/page-json-ld";

const automatedDeliveryOperationallyVerified = false;
const _title = automatedDeliveryOperationallyVerified
  ? "安全情報メールの登録"
  : "安全情報メールの新規登録は一時停止中です";
const _desc = automatedDeliveryOperationallyVerified
  ? "安全情報メールの登録と配信停止についてご案内します。"
  : "自動配信の運用確認中のため、メールアドレスの新規登録を一時停止しています。最新情報はRSSやサイト内で確認できます。";

export const metadata: Metadata = {
  alternates: { canonical: "/newsletter" },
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

const BENEFITS = [
  {
    icon: Bell,
    color: "blue",
    title: "最新通達・通知",
    desc: "厚労省の労働安全衛生通達を週3件ピックアップ。見逃しゼロに。",
  },
  {
    icon: Shield,
    color: "red",
    title: "注目の事故事例",
    desc: "実際に起きた労働災害事例を毎週1件。再発防止の参考に。",
  },
  {
    icon: TrendingUp,
    color: "emerald",
    title: "法改正情報",
    desc: "労働安全衛生法・関連法令の改正スケジュールをいち早くお知らせ。",
  },
  {
    icon: Heart,
    color: "purple",
    title: "安全活動 事例共有",
    desc: "現場からの安全活動・ヒヤリハット事例を毎週3件。",
  },
] as const;

const colorMap = {
  blue: "bg-blue-50 text-blue-600",
  red: "bg-red-50 text-red-600",
  emerald: "bg-emerald-50 text-emerald-600",
  purple: "bg-purple-50 text-purple-600",
} as const;

export default function NewsletterPage() {
  if (!automatedDeliveryOperationallyVerified) {
    return (
      <PageContainer width="narrow" paddingY="none" className="py-8 sm:py-12">
        <PageJsonLd name={_title} description={_desc} path="/newsletter" />
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100">
            <Mail className="h-7 w-7 text-amber-700" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{_title}</h1>
        </div>
        <section role="alert" className="mt-6 rounded-2xl border-2 border-amber-300 bg-amber-50 p-5 text-amber-950">
          <h2 className="font-bold">安全情報を確認するには</h2>
          <p className="mt-2 text-sm leading-7">
            {_desc}
          </p>
          <p className="mt-2 text-sm leading-7">
            メールを使わずに更新を確認するには、下のリンクから購読したいRSSを選んでください。
            サイトを開いたまま使う端末では、気象警報の通知も設定できます。
          </p>
          <a href="/notifications" className="mt-4 inline-flex min-h-[44px] items-center rounded-lg border border-amber-400 bg-white px-4 py-2 text-sm font-bold text-amber-950">
            RSSと端末通知の設定を見る
          </a>
        </section>
      </PageContainer>
    );
  }
  return (
    <PageContainer width="narrow" paddingY="none" className="py-8 sm:py-12">
      {/* SEO: WebPage + BreadcrumbList */}
      <PageJsonLd name={_title} description={_desc} path="/newsletter" />
      {/* ヘッダー */}
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100">
          <Mail className="h-7 w-7 text-emerald-600" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          {_title}
        </h1>
        <p className="mt-2 text-sm text-slate-500 leading-6">
          研究プロジェクトの応援者として登録して、<br className="hidden sm:block" />
          現場の安全に役立つ情報を毎週受け取りましょう。
        </p>
      </div>

      {/* 最上部の状態カード（未登録/登録完了）＋メリット＋登録フォーム */}
      <NewsletterPanel>
        {/* メリット */}
        <div className="my-8 grid gap-3 sm:grid-cols-2">
          {BENEFITS.map((b) => (
            <div
              key={b.title}
              className="flex items-start gap-3 rounded-xl border border-slate-100 bg-white p-4 shadow-sm"
            >
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${colorMap[b.color]}`}>
                <b.icon className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800">{b.title}</p>
                <p className="mt-0.5 text-xs text-slate-500 leading-5">{b.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </NewsletterPanel>

      {/* 信頼バッジ */}
      <p className="mt-6 text-center text-xs text-slate-400 leading-6">
        個人情報は配信目的のみに使用し、第三者には提供しません。
        配信停止はメール内のリンク1クリック。
        <br />
        安全AIポータル ─ その書類、AIに任せて、現場に行こう。
      </p>
    </PageContainer>
  );
}
