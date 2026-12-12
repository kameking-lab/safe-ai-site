import { WorkedExample } from "../../_components/worked-example";
import type { Metadata } from "next";
import { ScaffoldPage } from "@/components/scaffold-page";
import { ogImageUrl } from "@/lib/og-url";

const TITLE = "LGBTQ・SOGI配慮と職場の安全衛生";
const DESCRIPTION =
  "LGBTQの従業員を含め、着替えの場所や制服の受け取り方に困る人が希望を伝えやすい運用を考えます。希望する設備を使うために、本人が同僚の前で理由を説明しなくて済むようにします。";

export const metadata: Metadata = {
  alternates: { canonical: "/diversity/lgbtq" },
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

export default function DiversityLgbtqPage() {
  return (
    <ScaffoldPage
      backLabel="多様性と安全に戻る"
      backHref="/diversity"
      canonicalPath="/diversity/lgbtq"
      eyebrow="多様性 / LGBTQ・SOGI"
      title={TITLE}
      lead={DESCRIPTION}
      keyPoints={[
        "更衣場所の入口からロッカーまでを歩き、外からの視線、施錠、混雑、交替時間の制約を確認します。",
        "個別に使える場所や時間帯を整理し、利用方法を全員に案内します。本人が望まない別室利用を一方的に決めないようにします。",
        "貸与品は寸法と作業への適合を個別に確認し、交換の申出を人前で行わずに済む窓口を決めます。",
      ]}
      officialRefs={[
        {
          label: "パワーハラスメント防止対策（厚生労働省）— SOGIハラ・アウティング含む",
          href: "https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/koyou_roudou/koyoukintou/seisaku06/index.html",
        },
        {
          label: "性的マイノリティに関する相談窓口一覧（厚生労働省）",
          href: "https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/0000135090.html",
        },
      ]}
    >
      <WorkedExample
        title="応援先に個室があるか分からないとき"
        example="応援の手配担当が、全員分の準備として更衣場所の選択肢と鍵の受け渡しを照会します。本人には移動前に見取り図と利用時間を示し、希望する方法で勤務に間に合うか相談します。"
        question="予約表に利用理由を書いてもらう？"
        answer="空き時間の管理だけなら「使用中」の表示で足りるか検討します。利用者の氏名や事情が掲示から分からないようにし、管理上必要な連絡は個別に行います。"
      />
    </ScaffoldPage>
  );
}
