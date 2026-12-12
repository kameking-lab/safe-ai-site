import type { Metadata } from "next";
import Link from "next/link";
import { PageContainer } from "@/components/layout";
import { LEGAL_OPERATOR } from "@/lib/legal-operator";
import { OPERATOR_INFO_PATH, PUBLIC_BRAND, PUBLIC_OPERATOR } from "@/lib/public-operator";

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
      <p>運営・開発：{PUBLIC_OPERATOR}</p>
      <details className="rounded-xl border border-slate-300 px-4 dark:border-slate-700">
        <summary className="min-h-11 cursor-pointer py-3 font-bold">運営者情報を開く</summary>
        <dl className="space-y-3 pb-4 text-sm leading-6">
          <div><dt className="font-bold">運営会社</dt><dd>{LEGAL_OPERATOR.company}</dd></div>
          <div><dt className="font-bold">代表者</dt><dd>{LEGAL_OPERATOR.representative}</dd></div>
        </dl>
      </details>
      <p className="text-sm leading-7">
        運営会社の住所は、<Link href="/contact?category=other" prefetch={false} className="underline">お問い合わせ</Link>からご請求いただければ遅滞なく開示します。
      </p>
      <nav aria-label="運営に関する情報" className="flex flex-wrap gap-x-6 text-sm font-bold">
        <Link href="/contact" prefetch={false} className="inline-flex min-h-11 items-center underline">お問い合わせ</Link>
        <Link href="/about/quality" prefetch={false} className="inline-flex min-h-11 items-center underline">編集方針・訂正履歴</Link>
        <Link href="/pricing/terms" className="inline-flex min-h-11 items-center text-sm font-bold underline">
          特定商取引法に基づく表示
        </Link>
      </nav>
    </PageContainer>
  );
}
