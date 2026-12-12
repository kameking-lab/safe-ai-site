import { PRACTICE_REFS_CHECKED_ON, workplacePractices } from "../../_components/workplace-practices";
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
  const { example, keyPoints, resources, officialRefs } = workplacePractices["disability"];
  return (
    <ScaffoldPage
      backLabel="多様性と安全に戻る"
      backHref="/diversity"
      canonicalPath="/diversity/disability"
      eyebrow="多様性 / 障害者雇用"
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
