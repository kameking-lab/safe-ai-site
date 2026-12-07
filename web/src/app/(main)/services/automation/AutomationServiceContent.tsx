
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { InquiryTopicLink } from "@/components/inquiry-topic-link";
import { inquiryHref, inquiryTopics, type InquiryTopic } from "@/lib/inquiry/topics";
import { LegacyConsultAnchor } from "./LegacyConsultAnchor";

const examples = [
  ["csv-reporting", "同じ形式のExcelやCSVをまとめ、転記、重複確認、週次レポートの作成を効率化します。"],
  ["ky-document-automation", "KY・点検記録の入力項目をそろえ、確認が必要な記録を担当者が見つけやすい形にします。"],
  ["wbgt-weather-notifications", "WBGTや気象情報を確認する条件を整理し、担当者に知らせる仕組みを作ります。"],
  ["manuals", "担当者ごとに異なる作業手順を整理し、引き継ぎに使える手順書にまとめます。"],
  ["ai-utilization", "定型文書や社内資料を題材に、AIを試す業務と確認手順を決めます。"],
] satisfies [InquiryTopic, string][];

const button = "inline-flex min-h-12 items-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 font-bold text-white hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700";

export default function AutomationServiceContent() {
  return (
    <div data-automation-service className="mx-auto w-full max-w-6xl space-y-10 px-4 py-6 sm:px-6 sm:py-10">
      <LegacyConsultAnchor />
      <header id="overview" aria-labelledby="automation-title" data-primary-task="">
        <h1 id="automation-title" className="text-3xl font-black tracking-tight sm:text-5xl">業務自動化の外注・業務委託</h1>
        <p className="mt-4 max-w-2xl leading-7 text-slate-700 dark:text-slate-300">
          Excelの集計、帳票の作成、定型通知など、繰り返し作業の整理から仕組みづくり、引き継ぎまで承ります。一つの業務からご相談いただけます。
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link href={inquiryHref("automation")} prefetch={false} data-primary-action="true" className={button}>
            自動化・業務委託を相談する <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
          <Link href="/services/training" className="inline-flex min-h-11 items-center font-bold text-emerald-800 underline underline-offset-4 dark:text-emerald-300">安全・AIの出張講習を見る</Link>
        </div>
      </header>

      <section id="model-cases" aria-labelledby="automation-examples" className="scroll-mt-24">
        <h2 id="automation-examples" className="text-2xl font-black">ご相談いただける業務の例</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {examples.map(([topic, description]) => (
            <li key={topic} className="rounded-2xl border border-slate-200 p-5 dark:border-slate-700">
              <h3 className="font-black">{inquiryTopics[topic][1]}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-300">{description}</p>
              <InquiryTopicLink topic={topic} />
            </li>
          ))}
        </ul>
      </section>

      <section id="pricing" aria-labelledby="automation-estimate" className="scroll-mt-24 rounded-2xl bg-slate-100 p-5 dark:bg-slate-800">
        <h2 id="automation-estimate" className="text-2xl font-black">ご相談とお見積り</h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-3">
          <li><strong>業務を確認</strong><p className="mt-1 text-sm leading-6">現在の手順、作業頻度、使用中のツールを伺います。</p></li>
          <li><strong>対応範囲を決めてお見積り</strong><p className="mt-1 text-sm leading-6">自動化する範囲と人が確認する工程、納品物、進め方を決めます。</p></li>
          <li><strong>試作・確認・引き継ぎ</strong><p className="mt-1 text-sm leading-6">試作を確認していただき、調整後に操作手順とあわせてお渡しします。</p></li>
        </ol>
      </section>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <Link id="consult-form" href={inquiryHref("automation")} prefetch={false} className={button}>お問い合わせフォームへ</Link>
        <Link href="/training/safety-seminars" className="inline-flex min-h-11 items-center font-bold text-emerald-800 underline underline-offset-4 dark:text-emerald-300">安全研修の教材を見る</Link>
        <Link id="funding" href="/subsidies" className="inline-flex min-h-11 items-center font-bold text-emerald-800 underline underline-offset-4 dark:text-emerald-300">補助金・助成金の候補を見る</Link>
      </div>
    </div>
  );
}
