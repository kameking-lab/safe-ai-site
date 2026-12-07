
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Monitor } from "lucide-react";
import { PageJsonLd } from "@/components/page-json-ld";
import { InquiryTopicLink } from "@/components/inquiry-topic-link";
import { inquiryHref, inquiryTopics, type InquiryTopic } from "@/lib/inquiry/topics";
import { withSiteOpenGraph, withSiteTwitter } from "@/lib/seo-metadata";

const path = "/services/training";
const title = "安全・AIの出張講習";
const description = "安全教育・KY・熱中症予防から、AI活用と生成AIを使った開発演習まで。対象者と業務に合わせて内容を調整し、訪問またはオンラインで実施します。";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: path },
  openGraph: withSiteOpenGraph(path, { title, description }),
  twitter: withSiteTwitter({ card: "summary", title, description }),
};

const programs = [
  {
    name: "安全衛生", icon: BookOpen, topics: [
      ["safety-training", "新入社員や現場作業者向けに、作業前に見るポイントと事例を学ぶ。"],
      ["special-education", "社内で実施する特別教育の教材づくり、説明、演習を補助する。"],
      ["ky-briefing", "自社の作業を題材に危険を洗い出し、朝礼で共有する対策までまとめる。"],
      ["heat-illness-training", "作業者と管理者それぞれの立場で、作業前の準備と異変時の連絡を確認する。"],
    ],
  },
  {
    name: "生成AI", icon: Monitor, topics: [
      ["ai-utilization-training", "文書の下書きや要約で使い方を試し、入力できる情報と確認手順を整理する。"],
      ["vibe-coding", "生成AIに要件を伝え、小さな社内ツールを作り、テストして修正する。"],
    ],
  },
] satisfies { name: string; icon: typeof BookOpen; topics: [InquiryTopic, string][] }[];

const questions = [
  ["テーマや演習の題材は変えられますか？", "はい。たとえば、KYの演習を自社の荷役作業に合わせたり、AI研修を報告書の作成や日報の整理に絞ったりできます。"],
  ["訪問とオンラインのどちらに対応していますか？", "どちらもご相談いただけます。訪問の場合は開催地域、オンラインの場合は参加環境をお知らせください。"],
  ["特別教育について、どの範囲を依頼できますか？", "社内実施に向けた教材・説明・演習の補助をご相談いただけます。実施主体、担当範囲、記録や修了証の取り扱いは、お見積り前に確認します。"],
  ["費用はどのように決まりますか？", "講習内容、所要時間、人数、開催方法、資料の作成範囲を確認してお見積りします。"],
];

export default function TrainingServicePage() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-10 px-4 py-6 sm:px-6 sm:py-10">
      <PageJsonLd name={title} description={description} path={path} />
      <header className="rounded-3xl bg-slate-950 px-6 py-8 text-white sm:px-10 sm:py-12">
        <h1 className="max-w-3xl text-3xl font-black tracking-tight sm:text-5xl">{title}</h1>
        <p className="mt-4 max-w-2xl leading-7 text-slate-200">{description}</p>
        <Link href={inquiryHref("training")} prefetch={false} className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-xl bg-emerald-300 px-5 py-3 font-bold text-slate-950 hover:bg-emerald-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300">
          出張講習を相談する <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </header>

      <section aria-labelledby="training-programs">
        <h2 id="training-programs" className="text-2xl font-black">講習テーマ</h2>
        <p className="mt-2 leading-7 text-slate-700 dark:text-slate-300">企業・工事現場・事業所で、新入社員、現場の作業者、職長・安全衛生担当者、AIを使う部署の研修にご利用いただけます。</p>
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          {programs.map(({ name, icon: Icon, topics }) => (
            <section key={name} className="rounded-2xl border border-slate-200 p-5 dark:border-slate-700">
              <h3 className="flex items-center gap-2 text-xl font-black"><Icon aria-hidden="true" className="size-5 text-emerald-700 dark:text-emerald-300" />{name}</h3>
              <ul className="mt-2 divide-y divide-slate-200 dark:divide-slate-700">
                {topics.map(([topic, summary]) => (
                  <li key={topic} className="pt-4 pb-2">
                    <h4 className="font-bold">{inquiryTopics[topic][1]}</h4>
                    <p className="mt-1 text-sm leading-6 text-slate-700 dark:text-slate-300">{summary}</p>
                    <InquiryTopicLink topic={topic} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </section>

      <section aria-labelledby="training-flow">
        <h2 id="training-flow" className="text-2xl font-black">ご相談から実施まで</h2>
        <ol className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            ["テーマ・対象を聞く", "希望テーマ、対象者、人数、日程の目安をお知らせください。"],
            ["内容を調整してお見積り", "講義・演習の配分、訪問・オンラインの形式、配布資料の範囲を決めます。"],
            ["講習を実施", "当日の講習と演習を行い、取り決めた資料をお渡しします。"],
          ].map(([name, detail]) => (
            <li key={name} className="rounded-xl bg-slate-100 p-4 dark:bg-slate-800">
              <h3 className="font-bold">{name}</h3>
              <p className="mt-1 text-sm leading-6 text-slate-700 dark:text-slate-300">{detail}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="training-faq">
        <h2 id="training-faq" className="text-2xl font-black">よくある質問</h2>
        <div className="mt-3 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-700 dark:border-slate-700">
          {questions.map(([question, answer]) => (
            <details key={question} className="px-1">
              <summary className="min-h-12 cursor-pointer py-3 font-bold">{question}</summary>
              <p className="pb-4 text-sm leading-7 text-slate-700 dark:text-slate-300">{answer}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
