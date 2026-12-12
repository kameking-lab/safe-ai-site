import { WorkedExample } from "../../_components/worked-example";
import type { Metadata } from "next";
import { MHLW_MERGED_CHEMICAL_COUNT } from "@/lib/mhlw-chemicals";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ProductSearchPanel } from "@/components/product-search-panel";
import { RelatedPageCards } from "@/components/related-page-cards";
import { ogImageUrl } from "@/lib/og-url";

const _title = "SDS製品検索｜製品名から含有成分を確認";
const _desc =
  "製品名・メーカー名から内蔵SDSデータと含有成分を検索し、製品固有の最新SDSと収録済み公的情報の確認を支援します。成分の評価は化学物質RAで作業条件を確認して進めます。";

export const metadata: Metadata = {
  alternates: { canonical: "/chemical-ra/product-search" },
  title: _title,
  description: _desc,
  openGraph: {
    title: `${_title}`,
    description: _desc,
    images: [{ url: ogImageUrl(_title, _desc), width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    images: [ogImageUrl(_title, _desc)],
  },
};

export default function ProductSearchPage() {
  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pt-4">
        <Link
          href="/chemical-ra"
          className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2 py-1 text-sm text-slate-600 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          化学物質RA に戻る
        </Link>
      </div>
      <ProductSearchPanel />
      <WorkedExample
        title="似た製品名を見分ける手順"
        example="同じシリーズの洗浄剤でも、原液と希釈済み品では成分の割合が異なることがあります。容器の製品名・品番・供給者を控え、手元の安全データシート（SDS）の製品識別情報と照合します。候補を選んだ後も、成分ごとに名称と含有量の範囲を読み合わせます。"
        question="製品が見つからなければ、似た製品で評価できる？"
        answer="代用すると成分の違いを見落とします。供給者から該当製品の最新版のSDSを入手し、特定できない成分や濃度は推測で埋めず、確認事項として残してください。"
      />
      <RelatedPageCards
        heading="合わせて使う"
        pages={[
          {
            href: "/chemical-ra",
            label: "化学物質RA（手入力）",
            description:
              "成分名・CAS番号がわかっている場合の直接入力フォーム。",
            color: "emerald",
            cta: "手入力で評価",
          },
          {
            href: "/chemical-database",
            label: "化学物質検索DB",
            description: `厚労省 ${MHLW_MERGED_CHEMICAL_COUNT.toLocaleString()}物質（MHLW告示・NITE GHS・PRTR・化審/毒劇/化学兵器禁止/廃掃法をCAS統合）の規制区分・濃度基準値を横断検索。`,
            color: "blue",
            cta: "物質を調べる",
          },
          {
            href: "/goods",
            label: "安全用品カテゴリ",
            description:
              "SDSとRAで必要な種類を確認した後、購入候補のカテゴリを確認。",
            color: "amber",
            cta: "カテゴリを見る",
          },
        ]}
      />
    </>
  );
}
