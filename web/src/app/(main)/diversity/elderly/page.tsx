import { WorkedExample } from "../../_components/worked-example";
import type { Metadata } from "next";
import { ScaffoldPage } from "@/components/scaffold-page";
import { ogImageUrl } from "@/lib/og-url";

const TITLE = "高齢労働者の安全衛生｜通路と運搬作業の見直し";
const DESCRIPTION =
  "高齢の作業者を含む班で転倒を防ぐには、年齢だけで役割を決めず、歩きにくい場所や負担の大きい動作を本人から聞き取ります。空荷での巡視では気付きにくい場所に注目しましょう。";

export const metadata: Metadata = {
  alternates: { canonical: "/diversity/elderly" },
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

export default function DiversityElderlyPage() {
  return (
    <ScaffoldPage
      backLabel="多様性と安全に戻る"
      backHref="/diversity"
      canonicalPath="/diversity/elderly"
      eyebrow="多様性 / 高齢労働者"
      title={TITLE}
      lead={DESCRIPTION}
      keyPoints={[
        "屋内外の境目や床材の変わる場所を図面に記し、作業する時間帯に明るさと足元の見え方を確かめます。",
        "運ぶ荷物の大きさや持ち方を聞き、段差や曲がり角で視界を遮るものを洗い出します。",
        "通路の障害物や運搬方法を見直し、次の勤務で歩きやすさがどう変わったかを本人と確認します。",
      ]}
      officialRefs={[
        {
          label: "高年齢労働者の安全と健康確保のためのガイドライン（エイジフレンドリーガイドライン）",
          href: "https://www.mhlw.go.jp/stf/newpage_10987.html",
        },
        {
          label: "職場における腰痛予防対策指針（厚生労働省）",
          href: "https://www.mhlw.go.jp/stf/houdou/2r98520000034et4.html",
        },
      ]}
    >
      <WorkedExample
        title="夕方だけ見えにくい倉庫の出口"
        example="日中の巡視では目立つ段差でも、夕方には扉の影と重なることがあります。照明の向きや荷物の仮置き位置を見直し、改善後も同じ時間帯に出口の両側から床を確かめます。"
        question="本人が「慣れている」と言ったら？"
        answer="「最近、立ち止まって足元を見る場所はありますか」と行動を尋ねます。他の班にも同じ場所の見え方を聞き、通路全体の改善に生かします。"
      />
    </ScaffoldPage>
  );
}
