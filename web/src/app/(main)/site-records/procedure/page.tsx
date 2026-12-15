import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import type { Metadata } from "next";
import { ListOrdered } from "lucide-react";
import { PageContainer } from "@/components/layout";
import { PageHeader } from "@/components/page-header";
import { PageJsonLd } from "@/components/page-json-ld";
import { JsonLd } from "@/components/json-ld";
import { ogImageUrl } from "@/lib/og-url";
import { ProcedureClient } from "./procedure-client";

const _title = PUBLIC_COMMERCE_PAUSED ? "作業手順書 作成｜手順×危険（急所）×対策を1枚に・印刷・CSV" : "作業手順書 作成｜手順×危険（急所）×対策を1枚に・印刷・CSV（無料）";
const _desc =
  "作業を安全に進めるための作業手順書を、手順・危険（急所）・対策の3列で作成。使用する機械・工具、必要な資格・特別教育も記載し、印刷・CSV出力できます。雇入れ時教育・新規入場者教育・KYの土台となる現場の基本文書を、登録不要・この端末に保存して作れます。";

export const metadata: Metadata = {
  robots: { index: false, follow: true },
  title: _title,
  description: _desc,
  alternates: { canonical: "/site-records/procedure" },
  openGraph: {
    title: _title,
    description: _desc,
    images: [{ url: ogImageUrl(_title, _desc), width: 1200, height: 630 }],
  },
};

export default function ProcedurePage() {
  return (
    <PageContainer width="wide">
      <PageJsonLd
        name="作業手順書 作成"
        description={_desc}
        path="/site-records/procedure"
        breadcrumbs={[
          { name: "ホーム", url: "https://www.anzen-ai-portal.jp" },
          { name: "現場の安全記録キット", url: "https://www.anzen-ai-portal.jp/site-records" },
          { name: "作業手順書 作成", url: "https://www.anzen-ai-portal.jp/site-records/procedure" },
        ]}
      />
      <JsonLd
        schema={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "作業手順書 作成",
          url: "https://www.anzen-ai-portal.jp/site-records/procedure",
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          description: _desc,
          offers: { "@type": "Offer", price: "0", priceCurrency: "JPY" },
          isAccessibleForFree: true,
        }}
      />
      <div className="print:hidden">
        <PageHeader
          title="作業手順書 作成"
          description="手順×危険（急所）×対策の3列で作業手順書を作成。使用機械・必要資格も記載し、印刷・CSV。KY・受入教育の土台に。"
          icon={ListOrdered}
          iconColor="blue"
        />
      </div>
      <div className="mt-6">
        <ProcedureClient />
      </div>

      <section className="mt-8 max-w-3xl space-y-3 border-t pt-6 text-base leading-7 print:hidden">
        <h2 className="text-xl font-bold">手順をどこで区切るか</h2>
        <p>人の位置、使う道具、周囲の動きが変わるところで行を分けます。各行の「危険・急所」に起こり得ることを書き、隣の「対策」に作業者が取る行動を対応させます。</p>
        <p className="border-l-4 border-emerald-500 pl-4">
          <strong className="block">現場での例</strong>
          「台車を搬入口まで運ぶ」だけでは交差点の危険が埋もれます。「通路の角を曲がる」を独立させ、「棚で対向者が見えない」「角の手前で止まり、通路を確認」と並べます。
        </p>
        <details>
          <summary className="min-h-11 cursor-pointer py-2 font-bold">予定した通路が使えないときは？</summary>
          <p>いったん止まり、責任者と代替経路の段差や交差箇所を確認します。変わる行を書き直し、関係者で読み合わせてから再開します。</p>
        </details>
      </section>
    </PageContainer>
  );
}
