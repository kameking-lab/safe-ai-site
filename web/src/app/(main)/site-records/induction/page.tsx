import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import type { Metadata } from "next";
import { UserPlus } from "lucide-react";
import { PageContainer } from "@/components/layout";
import { PageHeader } from "@/components/page-header";
import { PageJsonLd } from "@/components/page-json-ld";
import { JsonLd } from "@/components/json-ld";
import { ogImageUrl } from "@/lib/og-url";
import { InductionClient } from "./induction-client";

const _title = PUBLIC_COMMERCE_PAUSED ? "新規入場者 受入教育 実施記録（安衛則35条対応）｜作成・印刷・名簿CSV" : "新規入場者 受入教育 実施記録（安衛則35条対応）｜無料で作成・印刷・名簿CSV";
const _desc =
  "新規入場者・雇入れ時の安全衛生教育を、労働安全衛生規則第35条の8項目＋現場ルールのチェックで実施記録に。受講記録の印刷、名簿のCSV出力に対応し、監督指導時の証跡づくりを支援します。登録不要・この端末に保存。";

export const metadata: Metadata = {
  robots: { index: false, follow: true },
  title: _title,
  description: _desc,
  alternates: { canonical: "/site-records/induction" },
  openGraph: {
    title: _title,
    description: _desc,
    images: [{ url: ogImageUrl(_title, _desc), width: 1200, height: 630 }],
  },
};

export default function InductionPage() {
  return (
    <PageContainer width="wide">
      <PageJsonLd
        name="新規入場者 受入教育 実施記録"
        description={_desc}
        path="/site-records/induction"
        breadcrumbs={[
          { name: "ホーム", url: "https://www.anzen-ai-portal.jp" },
          { name: "現場の安全記録キット", url: "https://www.anzen-ai-portal.jp/site-records" },
          { name: "新規入場者 受入教育 実施記録", url: "https://www.anzen-ai-portal.jp/site-records/induction" },
        ]}
      />
      <JsonLd
        schema={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "新規入場者 受入教育 実施記録",
          url: "https://www.anzen-ai-portal.jp/site-records/induction",
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          description: _desc,
          offers: { "@type": "Offer", price: "0", priceCurrency: "JPY" },
          isAccessibleForFree: true,
        }}
      />
      <div className="print:hidden">
        <PageHeader
          title="新規入場者 受入教育 実施記録"
          description="安衛法59条・安衛則35条の教育項目＋現場ルールをチェックして実施記録を作成。受講記録の印刷・名簿CSVに対応。"
          icon={UserPlus}
          iconColor="emerald"
        />
      </div>
      <div className="mt-6">
        <InductionClient />
      </div>

      <section className="mt-8 max-w-3xl space-y-3 border-t pt-6 text-base leading-7 print:hidden">
        <h2 className="text-xl font-bold">初めて入る人と一緒に確かめること</h2>
        <p>受講者の担当作業と当日の配置を照らし合わせ、本人が通る経路に沿って説明します。教育項目は実施した内容を振り返りながらチェックします。</p>
        <p className="border-l-4 border-emerald-500 pl-4">
          <strong className="block">現場での例</strong>
          荷受け担当なら、受付から荷下ろし場までの歩行経路を現場図で示し、「通路が荷物で塞がっていたらどこで止まり、誰に連絡しますか」と本人に尋ねます。
        </p>
        <details>
          <summary className="min-h-11 cursor-pointer py-2 font-bold">現地で案内できなかった区間は？</summary>
          <p>備考に未実施の区間と案内担当を残し、立入り前に改めて確認します。説明を聞いたことと、本人が経路を示せたことを分けて記録すると引き継げます。</p>
        </details>
      </section>
    </PageContainer>
  );
}
