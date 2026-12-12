import { WorkedExample } from "../../_components/worked-example";
import type { Metadata } from "next";
import { ScaffoldPage } from "@/components/scaffold-page";
import { ogImageUrl } from "@/lib/og-url";

const TITLE = "在宅勤務・テレワークの安全衛生管理";
const DESCRIPTION =
  "在宅勤務では、姿勢の負担や仕事を終えにくい時間帯が周囲に伝わりにくくなります。作業場所と連絡の取り方を分け、本人が困っている場面から調整しましょう。";

export const metadata: Metadata = {
  alternates: { canonical: "/diversity/remote" },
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

export default function DiversityRemotePage() {
  return (
    <ScaffoldPage
      backLabel="多様性と安全に戻る"
      backHref="/diversity"
      canonicalPath="/diversity/remote"
      eyebrow="多様性 / 在宅勤務・テレワーク"
      title={TITLE}
      lead={DESCRIPTION}
      keyPoints={[
        "普段の席で画面への映り込み、文字の読みやすさ、入力中の腕の位置を確認します。長く続けるとつらい動作をメモします。",
        "会議と入力作業が連続する時間帯を調べ、予定の間に姿勢を変えたり席を離れたりできる余地を作ります。",
        "終業の伝え方と緊急連絡の手段をチームで決めます。時間外に対応した仕事は実際の作業時間とともに記録します。",
      ]}
      officialRefs={[
        {
          label: "テレワークにおける適切な労務管理のためのガイドライン（厚生労働省）",
          href: "https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/koyou_roudou/roudoukijun/shigoto/guideline.html",
        },
        {
          label: "情報機器作業（VDT作業）における労働衛生管理のためのガイドライン",
          href: "https://www.mhlw.go.jp/content/000580827.pdf",
        },
      ]}
    >
      <WorkedExample
        title="午後の会議で画面が読みにくいとき"
        example="窓からの光を避けようと体をひねっている場合は、机や画面の向きを変え、同じ午後の時間帯に確認します。配置を変えられないなら、遮光や表示の拡大を試し、必要な備品を上司に相談します。"
        question="自宅の写真を共有せずに相談できる？"
        answer="まず「窓は背後、午後だけ画面に反射」と文章や簡単な見取り図で状況を伝えます。画像が必要な場合も、目的と閲覧者を確認し、家族や私物の写り込みを避けます。"
      />
    </ScaffoldPage>
  );
}
