import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import type { Metadata } from "next";
import { JsonLd, organizationSchema } from "@/components/json-ld";
import { PageJsonLd } from "@/components/page-json-ld";
import { InquiryTopicLink } from "@/components/inquiry-topic-link";
import { ServiceLanding } from "@/components/service-landing";
import { inquiryTopics, type InquiryTopic } from "@/lib/inquiry/topics";
import { withSiteOpenGraph, withSiteTwitter } from "@/lib/seo-metadata";
import { serviceSchema } from "@/lib/service-schema";

const path = "/services/training";
const title = "安全教育・生成AIの出張講習";
const description = "労働安全コンサルタントによる企業・団体向けの出張講習。安全大会、KY、熱中症、生成AIなどを、自社の仕事を題材に学べます。訪問・オンライン対応はご相談ください。";

export const metadata: Metadata = PUBLIC_COMMERCE_PAUSED ? {} : {
  title,
  description,
  alternates: { canonical: path },
  openGraph: withSiteOpenGraph(path, { title, description }),
  twitter: withSiteTwitter({ card: "summary", title, description }),
};

const programs = [
  {
    name: "現場の安全衛生", topics: [
      ["safety-training", "安全大会や新入社員研修に。一次資料や事故事例を使い、作業前に確認するポイントを整理します。"],
      ["special-education", "事業者が行う特別教育の準備を支援します。教材、説明、演習の担当範囲を事前に確認します。"],
      ["ky-briefing", "自社の作業で危険と対策を出し合い、次の朝礼で共有する行動までまとめます。"],
      ["heat-illness-training", "始業前の準備と、体調の異変に気づいたときの連絡・対応を、作業者と管理者それぞれの立場で確認します。"],
    ],
  },
  {
    name: "仕事で使う生成AI", topics: [
      ["ai-utilization-training", "日報の整理や報告書の下書きで演習し、入力してよいデータと出力の確認手順を決めます。"],
      ["vibe-coding", "生成AIに業務の要件を伝え、小さな社内ツールを試作して、動作確認と修正を体験します。"],
    ],
  },
] satisfies { name: string; topics: [InquiryTopic, string][] }[];

const questions = [
  { question: "建設業以外でも依頼できますか？", answer: "はい。製造、物流、サービス業など、業種を問わず企業・団体からご相談いただけます。実際の作業や参加者に合わせて題材を選びます。" },
  { question: "少人数でも、訪問やオンラインで依頼できますか？", answer: "少人数からご相談いただけます。訪問は開催地と日程、オンラインは参加環境を伺い、実施方法を調整します。" },
  { question: "特別教育はどこまで依頼できますか？", answer: "事業者が社内で実施する際の教材、説明、演習の補助を承ります。実施主体、講師の担当範囲、記録・修了証の扱いをお見積り前に確認します。" },
  { question: "検討段階でも見積りをお願いできますか？", answer: "はい。おおよその人数、開催地や実施方法、希望テーマが分かる範囲でお知らせください。訪問時の交通費・宿泊費や教材の追加作成は見積りでお知らせします。" },
];

export default function TrainingServicePage() {
  if (PUBLIC_COMMERCE_PAUSED) return null;
  return (
    <>
      <PageJsonLd name={title} description={description} path={path} />
      <JsonLd schema={[organizationSchema(), serviceSchema({
        path, title, description, category: "training",
        serviceType: ["出張安全教育", "安全大会の講話", "企業向け生成AI研修"],
      })]} />
      <ServiceLanding
        category="training"
        title={title}
        heading="自社の仕事を題材に、翌日から使える講習を。"
        description="安全大会や社内教育を企画する担当者へ。労働安全コンサルタントと、自社のKYや熱中症対策、日報・報告書での生成AI活用を練習します。企業・団体向けに、業種を問わずご相談いただけます。"
        action="講習を相談する"
        problems={[
          "安全大会で、ふだんの作業に結びつくテーマを選びたい。",
          "朝礼やKYで、何を確認すればよいかを班でそろえたい。",
          "生成AIをどの業務で使い、誰が出力を確認するか決めたい。",
        ]}
        steps={[
          { title: "参加者と題材を確認", description: "業種、参加者、人数、希望時期、開催地を伺います。普段の作業や帳票を題材にできます。" },
          { title: "内容と費用をご提案", description: "講話・演習の時間配分、配布資料と費用をお伝えします。内容と日程を確認してからご依頼いただけます。" },
          { title: "講習を実施", description: "訪問またはオンラインで講習を行います。演習を振り返り、次の朝礼や日常業務で使う手順を整理します。" },
        ]}
        prices={[
          { title: "安全講話・KY研修", yen: "55,000円", description: "1回60〜90分、20名程度まで。公開教材をもとに、テーマ1件の講話またはKY演習。" },
          { title: "生成AIの業務活用研修", yen: "88,000円", description: "オンライン1回、約2時間、10名程度まで。日報や報告書など、業務1件を題材にした演習。" },
        ]}
        priceNote="人数・時間・開催地域・内容で変わります。訪問時の交通費・宿泊費や資料の追加作成は、お見積りでご案内します。"
        questions={questions}
        resources={[
          { href: "/training/safety-seminars", label: "無料の安全研修スライドを見る" },
          { href: "/training/ai-seminars", label: "生成AIの公開教材を見る" },
          { href: "/ky", label: "KY用紙を作る" },
          { href: "/services/automation", label: "業務自動化の案内を見る" },
        ]}
      >
        <section aria-labelledby="training-programs">
          <h2 id="training-programs" className="text-2xl font-black">選べる講習テーマ</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {programs.map(({ name, topics }) => (
              <div key={name} className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
                <h3 className="text-lg font-bold">{name}</h3>
                <ul className="mt-2 divide-y divide-slate-200 dark:divide-slate-700">
                  {topics.map(([topic, detail]) => (
                    <li key={topic} className="py-3">
                      <h4 className="font-bold">{inquiryTopics[topic][1]}</h4>
                      <p className="mt-1 text-sm leading-6 text-slate-700 dark:text-slate-200">{detail}</p>
                      <InquiryTopicLink topic={topic} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </ServiceLanding>
    </>
  );
}
