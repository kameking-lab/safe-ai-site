import { PRACTICE_REFS_CHECKED_ON, workplacePractices } from "../../_components/workplace-practices";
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
  const { example, keyPoints, resources, officialRefs } = workplacePractices["elderly"];
  return (
    <ScaffoldPage
      backLabel="多様性と安全に戻る"
      backHref="/diversity"
      canonicalPath="/diversity/elderly"
      eyebrow="多様性 / 高齢労働者"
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
