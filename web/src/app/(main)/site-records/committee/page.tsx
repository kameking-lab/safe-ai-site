import type { Metadata } from "next";
import { Users } from "lucide-react";
import { PageContainer } from "@/components/layout";
import { PageHeader } from "@/components/page-header";
import { PageJsonLd } from "@/components/page-json-ld";
import { JsonLd } from "@/components/json-ld";
import { ogImageUrl } from "@/lib/og-url";
import { CommitteeClient } from "./committee-client";

const _title = "安全衛生委員会 議事録 作成（安衛法17〜19条対応）｜標準議題テンプレ・印刷・CSV";
const _desc =
  "毎月1回以上の開催が義務づけられる安全衛生委員会の議事録を、付議事項（安衛則21・22条）に基づく標準議題テンプレートで簡単に作成。決定事項・担当・期日まで記録し、3年間保存・労働者への周知（掲示・配布）用に印刷、CSV出力できます。登録不要・この端末に保存。";

export const metadata: Metadata = {
  robots: { index: false, follow: true },
  title: _title,
  description: _desc,
  alternates: { canonical: "/site-records/committee" },
  openGraph: {
    title: _title,
    description: _desc,
    images: [{ url: ogImageUrl(_title, _desc), width: 1200, height: 630 }],
  },
};

export default function CommitteePage() {
  return (
    <PageContainer width="wide">
      <PageJsonLd
        name="安全衛生委員会 議事録 作成"
        description={_desc}
        path="/site-records/committee"
        breadcrumbs={[
          { name: "ホーム", url: "https://www.anzen-ai-portal.jp" },
          { name: "現場の安全記録キット", url: "https://www.anzen-ai-portal.jp/site-records" },
          { name: "安全衛生委員会 議事録", url: "https://www.anzen-ai-portal.jp/site-records/committee" },
        ]}
      />
      <JsonLd
        schema={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "安全衛生委員会 議事録 作成",
          url: "https://www.anzen-ai-portal.jp/site-records/committee",
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          description: _desc,
          offers: { "@type": "Offer", price: "0", priceCurrency: "JPY" },
          isAccessibleForFree: true,
        }}
      />
      <div className="print:hidden">
        <PageHeader
          title="安全衛生委員会 議事録"
          description="付議事項に基づく標準議題テンプレートで議事録を作成。決定・担当・期日を記録し、3年保存・周知用に印刷・CSV出力。"
          icon={Users}
          iconColor="blue"
        />
      </div>
      <div className="mt-6">
        <CommitteeClient />
      </div>

      <section className="mt-8 max-w-3xl space-y-3 border-t pt-6 text-base leading-7 print:hidden">
        <h2 className="text-xl font-bold">議事録から次回の確認事項を作る</h2>
        <p>議題ごとに、報告された事実と、話し合って決めた措置を分けます。担当者が次回までに何を見せれば進捗が分かるかも決めておきます。</p>
        <p className="border-l-4 border-emerald-500 pl-4">
          <strong className="block">現場での例</strong>
          議題は「搬入口の混雑」。議事内容には「納品車の待機列が歩道にかかる」、決定事項には「物流担当が次回納品前に待機場所を変更し、当日の配置図を持ち寄る」と記します。
        </p>
        <details>
          <summary className="min-h-11 cursor-pointer py-2 font-bold">合意できなかった案はどう残す？</summary>
          <p>議事内容に保留の理由を残します。追加調査だけを決めた場合は、調べる人と回答期限を決定事項に書き、対策の採用と区別します。</p>
        </details>
      </section>
    </PageContainer>
  );
}
