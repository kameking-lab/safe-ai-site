import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import { InquiryTopicLink } from "@/components/inquiry-topic-link";
import { ServiceLanding } from "@/components/service-landing";
import { inquiryTopics, type InquiryTopic } from "@/lib/inquiry/topics";
import { AUTOMATION_PAGE_TITLE } from "./automation-service-schema";
import { LegacyConsultAnchor } from "./LegacyConsultAnchor";

const examples = [
  ["csv-reporting", "同じ形式のExcelやCSVを集計し、週報の表を作成。確認が必要な行を担当者に示します。"],
  ["ky-document-automation", "KY用紙や点検記録の様式をそろえ、転記・集計や記入漏れの確認を減らします。"],
  ["wbgt-weather-notifications", "担当者にWBGTや気象情報の確認を促す通知を用意します。通知条件と連絡先を事前に決めます。"],
  ["manuals", "作業の順番や判断の分岐を整理し、担当交代時に使える手順書にまとめます。"],
  ["ai-utilization", "定型文書の下書きや分類を試作し、入力データの範囲と担当者が確認する項目を決めます。"],
] satisfies [InquiryTopic, string][];

const questions = [
  { question: "一つの作業だけでも頼めますか？", answer: "はい。入力元が一つの週次集計など、対象を絞ってご相談いただけます。作業回数と負担を伺い、試す範囲を決めます。" },
  { question: "今のExcelやスプレッドシートを使えますか？", answer: "ファイル形式、利用環境、共有設定を確認して方法をご提案します。最初のご相談では、帳票名や項目など概要をお知らせください。" },
  { question: "納品後は誰が操作しますか？", answer: "試作を担当者に触っていただき、操作手順とあわせてお渡しします。例外時の手順や、継続的な保守が必要な場合の範囲もお見積り時に確認します。" },
  { question: "AIや有料サービスの利用料はかかりますか？", answer: "業務に合わせて必要なツールを選び、ライセンスや保守費用が発生する場合はお見積りでお伝えします。生成AIの出力に人の確認が必要な工程も決めます。" },
];

export default function AutomationServiceContent() {
  if (PUBLIC_COMMERCE_PAUSED) return null;
  return (
    <div data-automation-service>
      <LegacyConsultAnchor />
      <ServiceLanding
        category="automation"
        title={AUTOMATION_PAGE_TITLE}
        heading="転記・集計・通知を、まず一つの業務から。"
        description="小規模チームの業務自動化を承ります。Excelやスプレッドシートなど普段の道具を起点に、日報、KY、点検の帳票や定型通知を整え、社内で使える手順とあわせてお渡しします。"
        action="自動化・業務委託を相談する"
        problems={[
          "同じ数字を日報、集計表、報告書に何度も入力している。",
          "点検結果が別々のファイルにあり、未提出や記入漏れを探しにくい。",
          "毎週の通知や引き継ぎを、特定の担当者に頼っている。",
        ]}
        steps={[
          { title: "今の作業を確認", description: "作業頻度、使っているツール、入力と出力を伺い、最初に取り組む一件を決めます。" },
          { title: "見積りと試作", description: "対象範囲、費用、納品物を合意し、サンプルで試作します。担当者と結果や例外時の扱いを確認します。" },
          { title: "操作手順とともに納品", description: "実行方法、担当者が確認する箇所、手動での対応手順をお渡しします。" },
        ]}
        prices={[
          { title: "小規模な定型業務の自動化", yen: "88,000円", description: "1業務・1入力元が目安。同じ様式のCSVから週次集計を作るなど、試作・動作確認・操作手順を含む例です。" },
        ]}
        priceNote="利用人数・作業時間・訪問地域・内容（連携数や例外処理など）で変わります。外部ツール利用料・保守・出張費が必要な場合は、お見積りでご案内します。"
        questions={questions}
        resources={[
          { href: "/services/training", label: "安全教育・生成AIの出張講習を見る" },
          { href: "/training/safety-seminars", label: "安全研修の公開教材を見る" },
          { href: "/ky", label: "KY用紙を作る" },
          { href: "/subsidies", label: "補助金・助成金の候補を見る" },
        ]}
      >
        <section id="model-cases" aria-labelledby="automation-examples" className="scroll-mt-24">
          <h2 id="automation-examples" className="text-2xl font-black">自動化・業務委託の例</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {examples.map(([topic, description]) => (
              <li key={topic} className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
                <h3 className="font-bold">{inquiryTopics[topic][1]}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-200">{description}</p>
                <InquiryTopicLink topic={topic} />
              </li>
            ))}
          </ul>
        </section>
      </ServiceLanding>
    </div>
  );
}
