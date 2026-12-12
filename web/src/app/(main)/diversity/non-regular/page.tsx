import { PRACTICE_REFS_CHECKED_ON, workplacePractices } from "../../_components/workplace-practices";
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
  const { example, keyPoints, resources, officialRefs } = workplacePractices["non-regular"];
  return (
    <ScaffoldPage
      backLabel="多様性と安全に戻る"
      backHref="/diversity"
      canonicalPath="/diversity/non-regular"
      eyebrow="多様性 / 非正規雇用"
      title={TITLE}
      lead={DESCRIPTION}
      keyPoints={keyPoints}
      resources={resources}
      officialRefs={officialRefs}
      officialRefsCheckedOn={PRACTICE_REFS_CHECKED_ON}
    >
      <WorkedExample {...example} />
    </ScaffoldPage>
  );
}
