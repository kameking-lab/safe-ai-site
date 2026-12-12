import type { Metadata } from "next";
import { MlitResourcesClient } from "@/components/mlit-resources-client";
import { mlitResources } from "@/data/mlit-resources";
import { PageJsonLd } from "@/components/page-json-ld";
import { ogImageUrl } from "@/lib/og-url";

const SITE = "https://www.anzen-ai-portal.jp";
const TITLE = "国交省・建災防 安全資料DB";
const DESCRIPTION = `国土交通省（航空・道路・鉄道・港湾・河川）と建設業労働災害防止協会の安全関連ガイドライン・マニュアル・通達を ${mlitResources.length} 件横断検索。一次ソース（PDF・公式ページ）への直リンク付き。`;

export const metadata: Metadata = {
  alternates: { canonical: "/resources/mlit" },
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    locale: "ja_JP",
    siteName: "安全AIポータル",
    url: "https://www.anzen-ai-portal.jp/resources/mlit",
    images: [{ url: ogImageUrl(TITLE, DESCRIPTION), width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: [ogImageUrl(TITLE, DESCRIPTION)],
  },
};

export default function MlitResourcesPage() {
  return (
    <>
      <PageJsonLd
        name={TITLE}
        description={DESCRIPTION}
        path="/resources/mlit"
        breadcrumbs={[
          { name: "ホーム", url: SITE },
          { name: "厚労省一次資料DB", url: `${SITE}/resources` },
          { name: "国交省・建災防 安全資料DB", url: `${SITE}/resources/mlit` },
        ]}
      />
      <MlitResourcesClient />
      <section className="mx-auto my-6 max-w-3xl space-y-3 px-4 text-base leading-7 print:hidden">
        <h2 className="text-xl font-bold">工事条件に合う資料を選ぶ</h2>
        <p>工種と、工事中も周囲で続く活動を分けて考えます。候補を開いたら、発行主体、対象とする工事の範囲、改訂履歴を確認します。</p>
        <p>例えば道路沿いの工事なら、作業員の動線に加え、歩行者の迂回や工事車両の出入りに触れた箇所を探します。現場図と照らし、発注者に確認する点を余白に書き出します。</p>
        <details>
          <summary className="min-h-11 cursor-pointer py-2 font-bold">資料と現場の仕様書に違いがあったら？</summary>
          <p>両方の資料名、版、該当ページを控え、適用条件の違いを整理して発注者や現場責任者に照会してください。</p>
        </details>
      </section>
    </>
  );
}
