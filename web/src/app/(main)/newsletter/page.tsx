import type { Metadata } from "next";
import Link from "next/link";
import { Mail } from "lucide-react";
import { ogImageUrl } from "@/lib/og-url";
import { PageContainer } from "@/components/layout";
import { PageJsonLd } from "@/components/page-json-ld";

const _title = "安全情報メールとRSSのご案内";
const _desc = "このページでは安全情報メールの新規登録はできません。法改正や事故速報などの更新はRSSで確認できます。";

export const metadata: Metadata = {
  robots: { index: false, follow: true },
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

export default function NewsletterPage() {
  return (
    <PageContainer width="narrow" paddingY="none" className="py-8 sm:py-12">
      <PageJsonLd name={_title} description={_desc} path="/newsletter" />
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100">
          <Mail className="h-7 w-7 text-amber-700" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{_title}</h1>
      </div>
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 text-slate-900">
        <h2 className="font-bold">RSSで更新を確認する</h2>
        <p className="mt-2 text-sm leading-7">{_desc}</p>
        <p className="mt-2 text-sm leading-7">
          一覧から読みたい項目のリンク先をコピーし、お使いのRSSリーダーに追加してください。
        </p>
        <Link href="/notifications" className="mt-4 inline-flex min-h-[44px] items-center rounded-lg border border-amber-400 bg-white px-4 py-2 text-sm font-bold text-amber-950">
          RSSフィードの一覧を見る
        </Link>
      </section>
    </PageContainer>
  );
}
