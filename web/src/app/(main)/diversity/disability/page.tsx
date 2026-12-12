import { WorkedExample } from "../../_components/worked-example";
import type { Metadata } from "next";
import { ScaffoldPage } from "@/components/scaffold-page";
import { ogImageUrl } from "@/lib/og-url";

const TITLE = "障害者雇用 × 労働安全衛生";
const DESCRIPTION =
  "障害のある人と作業手順を見直すときは、本人がどの場面で情報を受け取りにくいかを一緒に確かめます。同じ持ち場でも、作業の向きや周囲の音で合図の伝わり方は変わります。";

export const metadata: Metadata = {
  alternates: { canonical: "/diversity/disability" },
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: `${TITLE}`,
    description: DESCRIPTION,
    images: [{ url: ogImageUrl(TITLE, DESCRIPTION), width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    images: [ogImageUrl(TITLE, DESCRIPTION)],
  },
};

export default function DiversityDisabilityPage() {
  return (
    <ScaffoldPage
      backLabel="多様性と安全に戻る"
      backHref="/diversity"
      canonicalPath="/diversity/disability"
      eyebrow="多様性 / 障害者雇用"
      title={TITLE}
      lead={DESCRIPTION}
      keyPoints={[
        "作業を始める、止める、避難する場面に分け、今の合図で迷うところを本人に尋ねます。相談は他の人に聞かれない場所で行います。",
        "音声、文字、身振りなど本人が受け取りやすい方法を組み合わせます。通常の姿勢で合図が分かるか、安全な状態で試します。",
        "本人と共有範囲を相談して、交替者に伝える合図と応答方法を手順書に残します。配置を変えたら再確認します。",
      ]}
      officialRefs={[
        {
          label: "厚労省 障害者の雇用の促進等に関する法律",
          href: "https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/koyou_roudou/koyou/shougaishakoyou/index.html",
        },
        {
          label: "独立行政法人 高齢・障害・求職者雇用支援機構（JEED）",
          href: "https://www.jeed.go.jp/",
        },
      ]}
    >
      <WorkedExample
        title="背を向けて検品する場合の工夫"
        example="背後からの呼びかけに気付きにくい場合、机の正面で確認できる表示を用意し、本人が応答するまで次の工程を待つ手順を試します。箱を積むと表示が隠れるなら、表示位置と仮置き場所を一緒に見直します。"
        question="担当者が休みの日はどうする？"
        answer="代わりの担当者とも合図と返答を練習します。交替者には「表示を出し、返答を待つ」と具体的に伝え、診断名など作業に関係のない情報は申し送りから外します。"
      />
    </ScaffoldPage>
  );
}
