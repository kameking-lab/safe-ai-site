
import { WorkedExample } from "../_components/worked-example";
import type { Metadata } from "next";
import Link from "next/link";
import { PageContainer } from "@/components/layout";
import { PageJsonLd } from "@/components/page-json-ld";
import { TranslatedPageHeader } from "@/components/translated-page-header";
import { withSiteOpenGraph, withSiteTwitter } from "@/lib/seo-metadata";
import { getInquiryDelivery, getInquiryMailFallback } from "@/lib/inquiry/mail-configuration";
import { getInquiryPrefill, type InquiryQuery } from "@/lib/inquiry/topics";
import InquiryForm from "./InquiryForm";

const title = "お問い合わせ";
const description = "安全・AIの出張講習、業務自動化の外注・業務委託、AI導入、サイトへのご意見・訂正を受け付けます。";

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
          descriptionEn="Ask about on-site training, automation, or AI adoption, or send site feedback."
          iconName="MessageSquare" iconColor="emerald" />
        <nav aria-label="サービス紹介" className="flex flex-wrap gap-x-5 text-sm font-bold text-emerald-800 dark:text-emerald-300">
          <Link href="/services/training" className="inline-flex min-h-11 items-center underline">出張講習のご案内</Link>
          <Link href="/services/automation" className="inline-flex min-h-11 items-center underline">業務自動化・業務委託のご案内</Link>
        </nav>
      </header>
      <WorkedExample
        title="相談内容の書き方"
        example="講習なら対象者と困っている作業、自動化なら今の転記元と完成させたい帳票を伝えると、相談の範囲が明確になります。例「巡視メモを月報に転記しています。未対応の指摘だけを翌月に引き継ぎたいです」。実名入りの帳票や認証情報は送らないでください。"
        question="掲載内容の訂正を依頼するには？"
        answer="該当ページのパス、見出し、疑問のある文、照合した公開資料の名称と該当箇所を記載してください。共有用の識別子や個人情報を含むURLは貼らず、画面名でお知らせください。"
      />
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
