import { PRACTICE_REFS_CHECKED_ON, workplacePractices } from "../../_components/workplace-practices";
import { WorkedExample } from "../../_components/worked-example";
import type { Metadata } from "next";
import { ScaffoldPage } from "@/components/scaffold-page";
import { ogImageUrl } from "@/lib/og-url";

const TITLE = "外国人労働者 × 労働安全衛生";
const DESCRIPTION =
  "外国人労働者と危険予知活動（KY）を行うときは、職場特有の略語を具体的な動作に置き換えます。口頭の指示と現場の表示が結び付くように、朝礼から作業開始まで同じ目印を使います。";

export const metadata: Metadata = {
  alternates: { canonical: "/diversity/foreign-workers" },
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

export default function DiversityForeignWorkersPage() {
  const { example, keyPoints, resources, officialRefs } = workplacePractices["foreign-workers"];
  return (
    <ScaffoldPage
      backLabel="多様性と安全に戻る"
      backHref="/diversity"
      canonicalPath="/diversity/foreign-workers"
      eyebrow="多様性 / 外国人労働者"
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
