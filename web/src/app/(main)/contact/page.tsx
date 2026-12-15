
import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import { WorkedExample } from "../_components/worked-example";
import type { Metadata } from "next";
import Link from "next/link";
import { PageContainer } from "@/components/layout";
import { PageJsonLd } from "@/components/page-json-ld";
import { TranslatedPageHeader } from "@/components/translated-page-header";
import { withSiteOpenGraph, withSiteTwitter } from "@/lib/seo-metadata";
import { getInquiryDelivery, getInquiryMailFallback } from "@/lib/inquiry/mail-configuration";
import { getInquiryPrefill, inquiryTopicHref, type InquiryQuery } from "@/lib/inquiry/topics";
import { OPERATOR_INFO_PATH } from "@/lib/public-operator";
import InquiryForm from "./InquiryForm";

const title = "お問い合わせ";
const description = PUBLIC_COMMERCE_PAUSED
  ? "サイトへのご意見、不具合の報告、掲載内容の訂正などを受け付けます。"
  : "安全・AIの出張講習、業務自動化の外注・業務委託、AI導入、サイトへのご意見・訂正を受け付けます。";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/contact" },
  openGraph: withSiteOpenGraph("/contact", { title, description }),
  twitter: withSiteTwitter({ card: "summary", title, description }),
};

export default async function ContactPage({ searchParams }: { searchParams: Promise<InquiryQuery> }) {
  const prefill = getInquiryPrefill(await searchParams);
  const fallbackEmail = getInquiryMailFallback();
  return (
    <PageContainer width="wide" className="space-y-6">
      <PageJsonLd name={title} description={description} path="/contact" />
      <header className="space-y-3">
        <TranslatedPageHeader titleJa={title} titleEn="Contact"
          descriptionJa={description}
          descriptionEn={PUBLIC_COMMERCE_PAUSED ? "Send feedback, report a problem or request a correction." : "Ask about on-site training, automation, or AI adoption, or send site feedback."}
          iconName="MessageSquare" iconColor="emerald" />
        <nav aria-label="お問い合わせに関する情報" className="flex flex-wrap gap-x-5 text-sm font-bold text-emerald-800 dark:text-emerald-300">
          <Link href="#consult-form" className="inline-flex min-h-11 items-center underline">フォームへ進む</Link>
          <Link href={OPERATOR_INFO_PATH} prefetch={false} className="inline-flex min-h-11 items-center underline">運営者情報</Link>
          {!PUBLIC_COMMERCE_PAUSED && (
            <>
              <Link href="/services/training" className="inline-flex min-h-11 items-center underline">出張講習のご案内</Link>
              <Link href="/services/automation" className="inline-flex min-h-11 items-center underline">業務自動化・業務委託のご案内</Link>
            </>
          )}
        </nav>
        <details className="rounded-xl border border-slate-300 px-4 text-sm leading-6 dark:border-slate-700" open={prefill.category === "feedback" || prefill.category === "other"}>
          <summary className="min-h-11 cursor-pointer py-3 font-bold">掲載内容の訂正・個人情報に関するご連絡</summary>
          <div className="space-y-2 pb-4">
            <p>
              <Link href={inquiryTopicHref("data-correction") + "#consult-form"} prefetch={false} className="font-bold underline">掲載内容の訂正を依頼する</Link>
              場合は、ページ名と該当箇所をお知らせください。検索語や共有用の識別子が含まれることがあるため、URLは不要です。
            </p>
            <p>
              <Link href="/contact?category=other#consult-form" prefetch={false} className="font-bold underline">個人情報の開示・訂正・削除のご請求</Link>
              は「その他」を選び、対象のサービスと希望する手続きをお書きください。パスワード、健康情報、第三者の個人情報、現場の機密情報は記載しないでください。
            </p>
          </div>
        </details>
      </header>
      {!PUBLIC_COMMERCE_PAUSED && (
        <WorkedExample
          title="相談内容の書き方"
          example="講習なら対象者と困っている作業、自動化なら今の転記元と完成させたい帳票を伝えると、相談の範囲が明確になります。例「巡視メモを月報に転記しています。未対応の指摘だけを翌月に引き継ぎたいです」。実名入りの帳票や認証情報は送らないでください。"
          question="参考資料と掲載内容が違うときは？"
          answer="「サイトへのご意見・訂正」を選び、どの見出しのどの文が、資料のどの記載と違うかをお知らせください。資料名と該当する章や表の名前があると照合できます。"
        />
      )}
      <div id="consult-form" data-inquiry-form className="scroll-mt-24">
        <InquiryForm key={JSON.stringify(prefill)} prefill={prefill} fallbackEmail={fallbackEmail} deliveryAvailable={Boolean(getInquiryDelivery())} />
      </div>
      <noscript>
        <style>{`[data-inquiry-form] { display: none !important; }`}</style>
        <p>
          フォームを利用するにはJavaScriptを有効にしてください。
          {fallbackEmail && <>メールでのお問い合わせは <a href={"mailto:" + fallbackEmail} className="font-bold underline">{fallbackEmail}</a> へお送りください。</>}
        </p>
      </noscript>
    </PageContainer>
  );
}
