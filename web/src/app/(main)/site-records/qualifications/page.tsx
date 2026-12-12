import type { Metadata } from "next";
import { GraduationCap } from "lucide-react";
import { PageContainer } from "@/components/layout";
import { PageHeader } from "@/components/page-header";
import { PageJsonLd } from "@/components/page-json-ld";
import { JsonLd } from "@/components/json-ld";
import { ogImageUrl } from "@/lib/og-url";
import { QualificationClient } from "./qualification-client";

const _title = "特別教育・資格 受講管理簿｜誰がどの資格・教育を修了したか記録・名簿CSV・印刷";
const _desc =
  "作業者ごとに、フルハーネス・玉掛け・足場・職長教育などの特別教育・技能講習・資格と取得日を記録。名簿CSV・印刷に対応し、有資格者への適正配置と「有資格者に作業させている」証跡づくりに使えます。登録不要・この端末に保存。必要資格の逆引きは資格判定ツールへ。";

export const metadata: Metadata = {
  title: _title,
  description: _desc,
  alternates: { canonical: "/site-records/qualifications" },
  openGraph: {
    title: _title,
    description: _desc,
    images: [{ url: ogImageUrl(_title, _desc), width: 1200, height: 630 }],
  },
};

export default function QualificationsPage() {
  return (
    <PageContainer width="wide">
      <PageJsonLd
        name="特別教育・資格 受講管理簿"
        description={_desc}
        path="/site-records/qualifications"
        breadcrumbs={[
          { name: "ホーム", url: "https://www.anzen-ai-portal.jp" },
          { name: "現場の安全記録キット", url: "https://www.anzen-ai-portal.jp/site-records" },
          { name: "特別教育・資格 受講管理簿", url: "https://www.anzen-ai-portal.jp/site-records/qualifications" },
        ]}
      />
      <JsonLd
        schema={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "特別教育・資格 受講管理簿",
          url: "https://www.anzen-ai-portal.jp/site-records/qualifications",
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          description: _desc,
          offers: { "@type": "Offer", price: "0", priceCurrency: "JPY" },
          isAccessibleForFree: true,
        }}
      />
      <div className="print:hidden">
        <PageHeader
          title="特別教育・資格 受講管理簿"
          description="作業者ごとに特別教育・技能講習・資格と取得日を記録。名簿CSV・印刷で、有資格者への適正配置の証跡に。"
          icon={GraduationCap}
          iconColor="emerald"
        />
      </div>
      <div className="mt-6">
        <QualificationClient />
      </div>

      <section className="mt-8 max-w-3xl space-y-3 border-t pt-6 text-base leading-7 print:hidden">
        <h2 className="text-xl font-bold">配置前に名簿と証明書を照らし合わせる</h2>
        <p>担当する作業と使用機械を具体的にし、資格・教育名で候補者を絞ります。本人の証明書で正式名称、対象範囲、取得日を確認し、似た名称をまとめずに記録します。</p>
        <p className="border-l-4 border-emerald-500 pl-4">
          <strong className="block">現場での例</strong>
          「運搬を担当」とだけ聞いたときは、車両の運転か、荷の積み下ろしの補助かを先に確認します。交代要員についても、実際に任せる作業ごとに照合します。
        </p>
        <details>
          <summary className="min-h-11 cursor-pointer py-2 font-bold">氏名が検索結果にあれば配置できる？</summary>
          <p>名簿は確認の入口です。証明書の範囲や現場の教育状況が分からないときは配置判断を保留し、担当者に照会します。共有用の名簿には不要な個人情報を載せないようにします。</p>
        </details>
      </section>
    </PageContainer>
  );
}
