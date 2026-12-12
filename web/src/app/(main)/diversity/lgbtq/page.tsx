import { PRACTICE_REFS_CHECKED_ON, workplacePractices } from "../../_components/workplace-practices";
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
  const { example, keyPoints, resources, officialRefs } = workplacePractices["lgbtq"];
  return (
    <ScaffoldPage
      backLabel="多様性と安全に戻る"
      backHref="/diversity"
      canonicalPath="/diversity/lgbtq"
      eyebrow="多様性 / LGBTQ・SOGI"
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
