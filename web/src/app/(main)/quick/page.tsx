import type { Metadata } from "next";
import Link from "next/link";
import { QuickLauncher } from "@/components/QuickLauncher";
import { PageContainer } from "@/components/layout";

import { PageJsonLd } from "@/components/page-json-ld";
const description = "朝礼を進める職長が、気象警報と事故事例を確認し、危険予知（KY）用紙に対策をまとめるためのページです。";

export const metadata: Metadata = {
  alternates: { canonical: "/quick" },
  title: "クイックアクセス",
  description,
};

export default function QuickPage() {
  return (
    <div className="min-h-[calc(100dvh-4rem)] bg-slate-50 dark:bg-slate-900">
      {/* SEO: WebPage + BreadcrumbList */}
      <PageJsonLd name="クイックアクセス" description={description} path="/quick" />
      <PageContainer paddingY="none" className="pt-6 pb-10">
        <header className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            朝礼クイックアクセス
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            朝礼を進める方へ。昨日から変わった作業や場所を聞き、危険と対策を班ごとに確認しましょう。
          </p>
        </header>
        <QuickLauncher />
        <section className="mx-auto my-6 max-w-3xl space-y-3 px-4 text-base leading-7 print:hidden">
          <h2 className="text-xl font-bold">朝礼前、どこから開く？</h2>
          <p>昨日から変わった条件を一つ選びます。天候が変わったら「気象警報」、初めての工程なら「事故事例を検索」から始め、班で決めた対策を「今日のKYを書く」にまとめます。</p>
          <p>雨の翌日に屋外で搬入するなら、地域の気象情報を確認し、実際の搬入路で水たまりやぬかるみを確認する人を決めます。</p>
          <details>
            <summary className="min-h-11 cursor-pointer py-2 font-bold">同じ作業が続く日は？</summary>
            <p>担当者の交代や資材の置き場所など、変わった点を班で挙げます。話題に迷ったら「朝礼ネタを読む」から近い場面を選んでください。</p>
          </details>
        </section>
        <section className="mt-6 rounded-2xl border border-slate-300 bg-white p-5 dark:bg-slate-800">
          <h2 className="text-lg font-bold">朝礼で使える質問例｜雨上がりの通路</h2>
          <p className="mt-2 leading-7">「いつもの通路で、今朝は滑りやすい場所がありましたか？」</p>
          <p className="mt-2 leading-7">場所が挙がったら、使う通路を全員で確認します。最後に「誰が、作業開始までに、何を確認しますか？」と聞き、担当と対策をKY用紙に残します。</p>
          <Link href="/morning-briefing" className="mt-2 inline-flex min-h-11 items-center font-bold underline underline-offset-4">
            朝礼ネタを読む
          </Link>
        </section>
      </PageContainer>
    </div>
  );
}
