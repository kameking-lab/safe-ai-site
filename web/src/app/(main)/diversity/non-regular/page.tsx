import { WorkedExample } from "../../_components/worked-example";
import type { Metadata } from "next";
import { ScaffoldPage } from "@/components/scaffold-page";
import { ogImageUrl } from "@/lib/og-url";

const TITLE = "非正規雇用労働者の安全衛生｜派遣・パート・アルバイト";
const DESCRIPTION =
  "派遣・パート・アルバイトの人が途中から合流する職場では、朝礼だけで手順変更を伝えると情報が届かないことがあります。勤務開始時と持ち場を移るときに確認する内容を決めます。";

export const metadata: Metadata = {
  alternates: { canonical: "/diversity/non-regular" },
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

export default function DiversityNonRegularPage() {
  return (
    <ScaffoldPage
      backLabel="多様性と安全に戻る"
      backHref="/diversity"
      canonicalPath="/diversity/non-regular"
      eyebrow="多様性 / 非正規雇用"
      title={TITLE}
      lead={DESCRIPTION}
      keyPoints={[
        "受入担当者は依頼した業務と実際の持ち場を照合し、任せる作業と判断に迷ったときの連絡先を本人に示します。",
        "始業時に前回勤務からの変更点を現地で伝えます。担当者が不在の時間帯は代理の説明者を決めます。",
        "作業が変わるときは説明済みの範囲を確認します。派遣の場合は派遣元と派遣先で業務範囲や教育の分担に食い違いがないか確認します。",
      ]}
      officialRefs={[
        {
          label: "派遣労働者に係る安全衛生管理の手引き（厚生労働省）",
          href: "https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/koyou_roudou/roudoukijun/haken/index.html",
        },
        {
          label: "パートタイム・有期雇用労働法の解説（厚生労働省）",
          href: "https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/0000046152.html",
        },
      ]}
    >
      <WorkedExample
        title="夕方の補充担当が朝礼に出られない場合"
        example="昼に搬入口が閉鎖されたら、掲示の貼り替えに加え、夕方の受入担当へ変更を引き継ぎます。補充担当と一緒に迂回路を歩き、古い案内が残っていないか確認してから荷物を動かします。"
        question="同じ職場で働いた経験があれば説明を省ける？"
        answer="前回の勤務日以降に変わった設備、通路、担当者を一緒に確認します。経験した作業と今回の依頼が違えば、必要な説明や教育を確認するまで新しい作業を任せません。"
      />
    </ScaffoldPage>
  );
}
