import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import { WorkedExample } from "../../_components/worked-example";
import type { Metadata } from "next";
import Link from "next/link";
import { PageContainer } from "@/components/layout";
import { LEGAL_OPERATOR } from "@/lib/legal-operator";
import { OPERATOR_INFO_PATH, PUBLIC_BRAND } from "@/lib/public-operator";

export const metadata: Metadata = {
  title: "運営者情報",
  description: "安全AIポータルの運営者情報とお問い合わせ先です。",
  alternates: { canonical: OPERATOR_INFO_PATH },
  robots: { index: false, follow: true },
};

export default function OperatorPage() {
  return (
    <PageContainer width="narrow" className="space-y-6">
      <h1 className="text-2xl font-bold">運営者情報</h1>
      <p className="leading-7">
        {PUBLIC_BRAND}は、現場の安全管理に必要な法令や災害事例を調べ、朝礼や危険予知活動（KY）の資料を作るためのサイトです。
      </p>
      <details className="rounded-xl border border-slate-300 px-4 dark:border-slate-700">
        <summary className="min-h-11 cursor-pointer py-3 font-bold">運営者情報を開く</summary>
        <dl className="space-y-3 pb-4 text-sm leading-6">
          <div><dt className="font-bold">運営会社</dt><dd>{LEGAL_OPERATOR.company}</dd></div>
          <div><dt className="font-bold">代表者</dt><dd>{LEGAL_OPERATOR.representative}</dd></div>
        </dl>
      </details>
      <p className="text-sm leading-7">
        運営会社の住所の開示をご希望の方は、<Link href="/contact?category=other" prefetch={false} className="underline">お問い合わせ</Link>で「その他」を選び、住所の開示を希望する旨をご記入ください。
      </p>
      <nav aria-label="運営に関する情報" className="flex flex-wrap gap-x-6 text-sm font-bold">
        <Link href="/contact" prefetch={false} className="inline-flex min-h-11 items-center underline">お問い合わせ</Link>
        <Link href="/privacy" prefetch={false} className="inline-flex min-h-11 items-center underline">プライバシーポリシー</Link>
        <Link href="/about/quality" prefetch={false} className="inline-flex min-h-11 items-center underline">編集方針・訂正履歴</Link>
        {!PUBLIC_COMMERCE_PAUSED && (
          <Link href="/pricing/terms" className="inline-flex min-h-11 items-center text-sm font-bold underline">
            特定商取引法に基づく表示
          </Link>
        )}
      </nav>
      <WorkedExample
        title="運営者に連絡する前に"
        example={PUBLIC_COMMERCE_PAUSED
          ? "掲載情報の確認は、お問い合わせにページ名と確認したい箇所を添えてください。"
          : "契約前に販売条件を調べる場合は、上の「特定商取引法に基づく表示」を開きます。掲載情報の確認は、お問い合わせにページ名と確認したい箇所を添えてください。"}
        question="住所の開示を請求する場合の記入例は？"
        answer="本文に「運営会社の住所の開示を希望します」と明記すると目的が伝わります。現場の住所や作業員名簿など、請求と関係のない情報は記載しないでください。"
      />
    </PageContainer>
  );
}
