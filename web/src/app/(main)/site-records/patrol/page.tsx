import type { Metadata } from "next";
import { Footprints } from "lucide-react";
import { PageContainer } from "@/components/layout";
import { PageHeader } from "@/components/page-header";
import { PageJsonLd } from "@/components/page-json-ld";
import { JsonLd } from "@/components/json-ld";
import { ogImageUrl } from "@/lib/og-url";
import { PatrolClient } from "./patrol-client";

const _title = "安全パトロール・職場巡視 記録｜チェック＋指摘の是正管理・印刷・CSV";
const _desc =
  "安全パトロール・職場巡視で、墜落・転落防止や換気などの確認結果をこの端末に保存できます。指摘ごとに場所・危険度・担当者・期日・是正状況を記録し、巡視記録の印刷や指摘事項のCSV出力ができます。";

export const metadata: Metadata = {
  robots: { index: false, follow: true },
  title: _title,
  description: _desc,
  alternates: { canonical: "/site-records/patrol" },
  openGraph: {
    title: _title,
    description: _desc,
    images: [{ url: ogImageUrl(_title, _desc), width: 1200, height: 630 }],
  },
};

export default function PatrolPage() {
  return (
    <PageContainer width="wide">
      <PageJsonLd
        name="安全パトロール・職場巡視 記録"
        description={_desc}
        path="/site-records/patrol"
        breadcrumbs={[
          { name: "ホーム", url: "https://www.anzen-ai-portal.jp" },
          { name: "現場の安全記録キット", url: "https://www.anzen-ai-portal.jp/site-records" },
          { name: "安全パトロール・職場巡視 記録", url: "https://www.anzen-ai-portal.jp/site-records/patrol" },
        ]}
      />
      <JsonLd
        schema={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "安全パトロール・職場巡視 記録",
          url: "https://www.anzen-ai-portal.jp/site-records/patrol",
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          description: _desc,
          offers: { "@type": "Offer", price: "0", priceCurrency: "JPY" },
          isAccessibleForFree: true,
        }}
      />
      <div className="print:hidden">
        <PageHeader
          title="安全パトロール・職場巡視 記録"
          description="墜落・転落防止や換気などの項目を確認し、指摘ごとに担当者・期日・是正状況を記録します。印刷・CSV出力に対応。"
          icon={Footprints}
          iconColor="red"
        />
      </div>
      <div className="mt-6">
        <PatrolClient />
      </div>

      <section className="mt-8 max-w-3xl space-y-3 border-t pt-6 text-base leading-7 print:hidden">
        <h2 className="text-xl font-bold">巡視で見つけた問題を是正まで追う</h2>
        <p>指摘場所は別の班でも探せるよう、建物名や柱番号など動かない目印で示します。今すぐ取った措置と、後で必要な改善を分けて担当と期日を決めます。</p>
        <p className="border-l-4 border-emerald-500 pl-4">
          <strong className="block">現場での例</strong>
          「西倉庫の柱B前で避難通路に空箱が張り出し。巡視中に撤去。倉庫担当が次の搬入までに空箱置場を移す」。次回は荷物が増える時間帯に同じ場所を見ます。
        </p>
        <details>
          <summary className="min-h-11 cursor-pointer py-2 font-bold">その場で片付けたら完了？</summary>
          <p>置場の変更も決めた場合は、その実施と通路の状態を確認してから完了にします。未解決の点は次の巡視担当に引き継ぎます。</p>
        </details>
      </section>
    </PageContainer>
  );
}
