import { PRACTICE_REFS_CHECKED_ON, workplacePractices } from "../../_components/workplace-practices";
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
  const { example, keyPoints, resources, officialRefs } = workplacePractices["remote"];
  return (
    <ScaffoldPage
      backLabel="多様性と安全に戻る"
      backHref="/diversity"
      canonicalPath="/diversity/remote"
      eyebrow="多様性 / 在宅勤務・テレワーク"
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
