import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import type { Metadata } from "next";
import { AlertTriangle } from "lucide-react";
import { PageContainer } from "@/components/layout";
import { PageHeader } from "@/components/page-header";
import { PageJsonLd } from "@/components/page-json-ld";
import { JsonLd } from "@/components/json-ld";
import { ogImageUrl } from "@/lib/og-url";
import { NearMissClient } from "./near-miss-client";

const _title = PUBLIC_COMMERCE_PAUSED ? "ヒヤリハット報告・集計｜事故の型別に傾向分析・是正管理・印刷・CSV" : "ヒヤリハット報告・集計｜事故の型別に傾向分析・是正管理・印刷・CSV（無料）";
const _desc =
  "現場のヒヤリハットを記録・蓄積し、事故の型別に件数を自動集計して傾向を可視化。要因・対策・是正状況まで管理し、印刷・CSVで月次集計・共有できます。重大災害を未然に防ぐ予防活動を、登録不要・この端末に保存して継続できます。";

export const metadata: Metadata = {
  robots: { index: false, follow: true },
  title: _title,
  description: _desc,
  alternates: { canonical: "/site-records/near-miss" },
  openGraph: {
    title: _title,
    description: _desc,
    images: [{ url: ogImageUrl(_title, _desc), width: 1200, height: 630 }],
  },
};

export default function NearMissPage() {
  return (
    <PageContainer width="wide">
      <PageJsonLd
        name="ヒヤリハット報告・集計"
        description={_desc}
        path="/site-records/near-miss"
        breadcrumbs={[
          { name: "ホーム", url: "https://www.anzen-ai-portal.jp" },
          { name: "現場の安全記録キット", url: "https://www.anzen-ai-portal.jp/site-records" },
          { name: "ヒヤリハット報告・集計", url: "https://www.anzen-ai-portal.jp/site-records/near-miss" },
        ]}
      />
      <JsonLd
        schema={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "ヒヤリハット報告・集計",
          url: "https://www.anzen-ai-portal.jp/site-records/near-miss",
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          description: _desc,
          offers: { "@type": "Offer", price: "0", priceCurrency: "JPY" },
          isAccessibleForFree: true,
        }}
      />
      <div className="print:hidden">
        <PageHeader
          title="ヒヤリハット報告・集計"
          description="現場のヒヤリハットを蓄積し、事故の型別に傾向を集計。要因・対策・是正状況を管理し、印刷・CSVで月次集計に。"
          icon={AlertTriangle}
          iconColor="amber"
        />
      </div>
      <div className="mt-6">
        <NearMissClient />
      </div>

      <section className="mt-8 max-w-3xl space-y-3 border-t pt-6 text-base leading-7 print:hidden">
        <h2 className="text-xl font-bold">「ヒヤッとした瞬間」から対策を考える</h2>
        <p>場所と作業を絞り、何と何がどのように接近したかを書きます。けがをしなかった理由も残すと、次に同じ条件が重なったときの危険を想像できます。</p>
        <p className="border-l-4 border-emerald-500 pl-4">
          <strong className="block">現場での例</strong>
          「冷蔵庫の出口で、出てきた人と台車が接触しそうになった。声が聞こえて止まれた」。要因には「扉の脇の荷物で見通しが悪い」、対策には「仮置場を移し、両側から視界を確認」と記入します。
        </p>
        <details>
          <summary className="min-h-11 cursor-pointer py-2 font-bold">同じ場所の報告が続いたら？</summary>
          <p>発生時刻や荷物の配置を比べます。対策後にも起きた場合は、どの条件で対策が効かなかったかを次の巡視で確かめます。</p>
        </details>
      </section>
    </PageContainer>
  );
}
