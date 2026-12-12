import type { Metadata } from "next";
import { FileWarning } from "lucide-react";
import { PageContainer } from "@/components/layout";
import { PageHeader } from "@/components/page-header";
import { PageJsonLd } from "@/components/page-json-ld";
import { JsonLd } from "@/components/json-ld";
import { ogImageUrl } from "@/lib/og-url";
import { IncidentReportClient } from "./incident-report-client";

const _title = "労働者死傷病報告 作成補助（下書き）｜労災発生時の届出に必要な情報を整理・印刷";
const _desc =
  "労働災害で労働者が死亡・休業したときに必要な「労働者死傷病報告」の提出に向けて、事業場・被災者・災害発生状況などの情報を整理する下書きを作成。印刷・保存に対応し、電子申請の前準備に使えます。提出様式そのものではありません。登録不要・この端末に保存。";

export const metadata: Metadata = {
  robots: { index: false, follow: true },
  title: _title,
  description: _desc,
  alternates: { canonical: "/site-records/incident-report" },
  openGraph: {
    title: _title,
    description: _desc,
    images: [{ url: ogImageUrl(_title, _desc), width: 1200, height: 630 }],
  },
};

export default function IncidentReportPage() {
  return (
    <PageContainer width="wide">
      <PageJsonLd
        name="労働者死傷病報告 作成補助"
        description={_desc}
        path="/site-records/incident-report"
        breadcrumbs={[
          { name: "ホーム", url: "https://www.anzen-ai-portal.jp" },
          { name: "現場の安全記録キット", url: "https://www.anzen-ai-portal.jp/site-records" },
          { name: "労働者死傷病報告 作成補助", url: "https://www.anzen-ai-portal.jp/site-records/incident-report" },
        ]}
      />
      <JsonLd
        schema={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "労働者死傷病報告 作成補助",
          url: "https://www.anzen-ai-portal.jp/site-records/incident-report",
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          description: _desc,
          offers: { "@type": "Offer", price: "0", priceCurrency: "JPY" },
          isAccessibleForFree: true,
        }}
      />
      <div className="print:hidden">
        <PageHeader
          title="労働者死傷病報告 作成補助（下書き）"
          description="労災発生時の届出に必要な情報を整理。印刷・保存で電子申請の前準備に。提出様式そのものではありません。"
          icon={FileWarning}
          iconColor="red"
        />
      </div>
      <div className="mt-6">
        <IncidentReportClient />
      </div>

      <section className="mt-8 max-w-3xl space-y-3 border-t pt-6 text-base leading-7 print:hidden">
        <h2 className="text-xl font-bold">発生状況を時系列で下書きする</h2>
        <p>救護と現場の安全確保を優先します。下書きでは、発生直前の作業、周囲の状態、起きたことを順に並べ、聞き取りと現場で確認した内容を区別します。</p>
        <p className="border-l-4 border-emerald-500 pl-4">
          <strong className="block">現場での例</strong>
          「倉庫北口で空の台車を押していた。本人によると、扉を越える際に前輪が止まり、前方に転倒した。現場確認時、敷居に段差があった」。段差が原因かどうかは調査事項に残します。
        </p>
        <details>
          <summary className="min-h-11 cursor-pointer py-2 font-bold">目撃者の説明が食い違ったら？</summary>
          <p>一致する部分と未確認の点を分け、推測で空欄を埋めません。提出の要否や期限は調査と並行して担当窓口に確認します。この画面で保存しても提出は完了しません。</p>
        </details>
      </section>
    </PageContainer>
  );
}
