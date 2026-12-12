import type { Metadata } from "next";
import { CalendarRange } from "lucide-react";
import { PageContainer } from "@/components/layout";
import { PageHeader } from "@/components/page-header";
import { PageJsonLd } from "@/components/page-json-ld";
import { JsonLd } from "@/components/json-ld";
import { ogImageUrl } from "@/lib/og-url";
import { MonthlyReportClient } from "./monthly-report-client";

const _title = "月次安全衛生レポート 自動集計｜パトロール・ヒヤリ・点検・教育・委員会を1枚に（印刷）";
const _desc =
  "現場の安全記録キット（安全パトロール・ヒヤリハット・作業開始前点検・受入教育・安全衛生委員会・WBGT記録）の当月分を自動集計し、月次の安全衛生報告書を1枚で作成・印刷。元請提出・社内報告・委員会資料づくりの手間を大幅に削減します。登録不要・この端末のデータから生成。";

export const metadata: Metadata = {
  robots: { index: false, follow: true },
  title: _title,
  description: _desc,
  alternates: { canonical: "/site-records/monthly" },
  openGraph: {
    title: _title,
    description: _desc,
    images: [{ url: ogImageUrl(_title, _desc), width: 1200, height: 630 }],
  },
};

export default function MonthlyReportPage() {
  return (
    <PageContainer width="wide">
      <PageJsonLd
        name="月次安全衛生レポート 自動集計"
        description={_desc}
        path="/site-records/monthly"
        breadcrumbs={[
          { name: "ホーム", url: "https://www.anzen-ai-portal.jp" },
          { name: "現場の安全記録キット", url: "https://www.anzen-ai-portal.jp/site-records" },
          { name: "月次安全衛生レポート", url: "https://www.anzen-ai-portal.jp/site-records/monthly" },
        ]}
      />
      <JsonLd
        schema={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "月次安全衛生レポート 自動集計",
          url: "https://www.anzen-ai-portal.jp/site-records/monthly",
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          description: _desc,
          offers: { "@type": "Offer", price: "0", priceCurrency: "JPY" },
          isAccessibleForFree: true,
        }}
      />
      <div className="print:hidden">
        <PageHeader
          title="月次安全衛生レポート（自動集計）"
          description="記録キットの当月分（パトロール・ヒヤリ・点検・教育・委員会・WBGT）を自動集計し、月次報告を1枚で作成・印刷。"
          icon={CalendarRange}
          iconColor="emerald"
        />
      </div>
      <div className="mt-6">
        <MonthlyReportClient />
      </div>

      <section className="mt-8 max-w-3xl space-y-3 border-t pt-6 text-base leading-7 print:hidden">
        <h2 className="text-xl font-bold">報告前に集計範囲を確かめる</h2>
        <p>対象月を選び、元の記録と件数を照合します。現場名は報告書に載せる名称です。入力しても集計対象は絞られないため、同じ端末で複数現場を扱う場合は内訳を確認します。</p>
        <p className="border-l-4 border-emerald-500 pl-4">
          <strong className="block">現場での例</strong>
          所見には「東棟の通路に関する指摘が継続。仮置場を変更したので、次回巡視では搬入直後に通路幅を確認」と書くと、翌月の確認につながります。
        </p>
        <details>
          <summary className="min-h-11 cursor-pointer py-2 font-bold">報告があったのに集計がゼロなのは？</summary>
          <p>記録を保存した端末とブラウザー、記録日、対象月を照合してください。別端末の分は担当者から集め、重複を除いてから報告します。未入力の月を無災害と判断することはできません。</p>
        </details>
      </section>
    </PageContainer>
  );
}
