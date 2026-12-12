import { WorkedExample } from "../../_components/worked-example";
import type { Metadata } from "next";
import { ScaffoldPage } from "@/components/scaffold-page";
import { ogImageUrl } from "@/lib/og-url";

const TITLE = "SOGI と職場の安全衛生";
const DESCRIPTION =
  "性的指向・性自認（SOGI）に関する相談を受けたときは、困っている言動への対応と、本人の情報を誰に伝えるかを分けて考えます。本人の了解なく周囲に伝えるアウティングによる二次被害を防ぎます。";

export const metadata: Metadata = {
  alternates: { canonical: "/diversity/sogi" },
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

export default function DiversitySogiPage() {
  return (
    <ScaffoldPage
      backLabel="多様性と安全に戻る"
      backHref="/diversity"
      canonicalPath="/diversity/sogi"
      eyebrow="多様性 / SOGI"
      title={TITLE}
      lead={DESCRIPTION}
      keyPoints={[
        "人目を避けて話せる場所を選び、今も続く言動や差し迫った危険があるか、本人が望む連絡方法は何かを確認します。",
        "聞いた事実と相談者の希望を分けて記録します。記録の保管先と閲覧者、対応に必要な共有の範囲を説明します。",
        "関係者への確認で本人が特定される可能性も伝え、進め方と次回の連絡方法を相談します。対応後に詮索や不利益が生じていないか確かめます。",
      ]}
      officialRefs={[
        {
          label: "厚労省 職場におけるパワーハラスメント対策",
          href: "https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/koyou_roudou/koyoukintou/seisaku06/index.html",
        },
        {
          label: "法務省 性的指向・性自認（SOGI）と人権",
          href: "https://www.moj.go.jp/JINKEN/LGBT/index.html",
        },
      ]}
    >
      <WorkedExample
        title="休憩室で私生活を繰り返し聞かれる場合"
        example="班長はその場で「答えたくない私生活の質問はやめましょう」と言動を止めます。後から個別に話を聞き、全体への注意喚起で相談者や具体的なやり取りを明かさずに済むか検討します。"
        question="上司に相談記録をそのまま転送してよい？"
        answer="上司に依頼する対応を明確にし、必要な情報と伝え方を本人と確認します。上司が相談の対象なら別の窓口を選びます。安全確保のため緊急の共有が必要な場合も範囲を絞ります。"
      />
    </ScaffoldPage>
  );
}
