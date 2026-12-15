import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import type { Metadata } from "next";
import Link from "next/link";
import { PageContainer } from "@/components/layout";
import { PRO_TERMS_COPY } from "@/lib/pro-terms-copy";

export const metadata: Metadata = PUBLIC_COMMERCE_PAUSED ? {} : {
  title: "安全AI Pro の条件・特定商取引法に基づく表示",
  robots: { index: false, follow: true },
  alternates: { canonical: "/pricing/terms" },
};

export default function ProTermsPage() {
  if (PUBLIC_COMMERCE_PAUSED) return null;
  return (
    <PageContainer width="narrow" className="py-10">
      <h1 className="text-2xl font-bold text-slate-900">安全AI Pro の条件・特定商取引法に基づく表示</h1>
      <dl className="mt-6 space-y-4 rounded-xl border border-slate-200 bg-white p-5 text-sm leading-6 text-slate-800">
        <div><dt className="font-semibold">販売価格</dt><dd>{PRO_TERMS_COPY.price}</dd></div>
        <div><dt className="font-semibold">内容</dt><dd>写真からKY（KYの記録をサーバーに3年保管、解約後90日はPDFの取り出しのみ）、法令AIチャット、事故事例の原因と対策のAI、AIで整える音声入力。AIの機能には、ふつうに使う分には足りる1日の上限があり、日本時間0時に回復します。アプリでは気象警報の登録10地点と通知。ウェブとアプリで同じ会員として使えます。資料の閲覧・検索は無料のままです。</dd></div>
        <div><dt className="font-semibold">支払方法・時期</dt><dd>{PRO_TERMS_COPY.payment}</dd></div>
        <div><dt className="font-semibold">AIの利用条件</dt><dd>サービス全体の月間AI原価上限に達した場合、個人の残り回数があってもAI生成を停止します。停止中の提供状況・返金の相談はお問い合わせ窓口で受け付けます。</dd></div>
        <div><dt className="font-semibold">提供時期</dt><dd>支払確認後すぐに使えます。</dd></div>
        <div><dt className="font-semibold">解約</dt><dd>{PRO_TERMS_COPY.cancellation}</dd></div>
        <div><dt className="font-semibold">返金</dt><dd>{PRO_TERMS_COPY.refund}</dd></div>
        <div><dt className="font-semibold">販売者・連絡先</dt><dd>販売業者の名称、代表者の氏名、住所、電話番号は、ご請求があれば書面またはメールで遅滞なく開示します。<Link href="/contact?category=other" prefetch={false} className="underline">開示を請求する</Link></dd></div>
      </dl>
      <nav className="mt-6 flex flex-wrap gap-4 text-sm">
        <Link className="underline" href="/pricing">料金</Link>
        <Link className="underline" href="/terms">利用規約</Link>
        <Link className="underline" href="/privacy">プライバシーポリシー</Link>
      </nav>
    </PageContainer>
  );
}
