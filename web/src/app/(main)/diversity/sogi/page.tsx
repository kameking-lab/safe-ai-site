import { PRACTICE_REFS_CHECKED_ON, workplacePractices } from "../../_components/workplace-practices";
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
  const { example, keyPoints, resources, officialRefs } = workplacePractices["sogi"];
  return (
    <ScaffoldPage
      backLabel="多様性と安全に戻る"
      backHref="/diversity"
      canonicalPath="/diversity/sogi"
      eyebrow="多様性 / SOGI"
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
