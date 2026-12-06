import type { Metadata } from "next";
import { withSiteOpenGraph } from "@/lib/seo-metadata";
import { PageContainer } from "@/components/layout";
import { PageJsonLd } from "@/components/page-json-ld";
import { PUBLIC_COMPANY, PUBLIC_REPRESENTATIVE } from "@/lib/public-operator";

const DESCRIPTION = "安全AIポータルを運営する会社の情報セキュリティ基本方針です。";

export const metadata: Metadata = {
  title: "情報セキュリティ基本方針",
  description: DESCRIPTION,
  alternates: { canonical: "/security-policy" },
  openGraph: withSiteOpenGraph("/security-policy", {
    title: "情報セキュリティ基本方針",
    description: DESCRIPTION,
  }),
};

const POLICIES = [
  {
    title: "経営者の責任",
    body: "経営者が先頭に立ち、情報セキュリティの取り組みを続け、見直して良くしていきます。",
  },
  {
    title: "社内体制の整備",
    body: "情報セキュリティの責任者を決め、守るべき対策を社内のルールとして定めて運用します。",
  },
  {
    title: "従業員の取組",
    body: "業務に関わる者は、必要な知識と技術を身につけ、日々の業務で対策を守ります。",
  },
  {
    title: "法令及び契約上の要求事項の遵守",
    body: "個人情報保護法などの法令や国の指針、お客様との契約で求められる事項を守ります。",
  },
  {
    title: "違反及び事故への対応",
    body: "法令や契約への違反、情報の漏えいなどの事故が起きたときは、すぐに対応し、再発を防ぎます。",
  },
] as const;

export default function SecurityPolicyPage() {
  return (
    <PageContainer width="narrow" className="space-y-8">
      <PageJsonLd name="情報セキュリティ基本方針" description={DESCRIPTION} path="/security-policy" />
      <div>
        <h1 className="text-xl font-bold text-slate-900">情報セキュリティ基本方針</h1>
        <p className="mt-3 text-sm leading-7 text-slate-600">
          当社は、お客様からお預かりした情報と当社の情報を守るため、次の方針に取り組みます。
        </p>
      </div>

      <ol className="space-y-5">
        {POLICIES.map((policy, index) => (
          <li key={policy.title} className="space-y-1">
            <h2 className="text-base font-bold text-slate-900">
              {index + 1}. {policy.title}
            </h2>
            <p className="text-sm leading-7 text-slate-600">{policy.body}</p>
          </li>
        ))}
      </ol>

      <div className="space-y-1 text-right text-sm text-slate-700">
        <p>制定日 2026年12月6日</p>
        <p>{PUBLIC_COMPANY}</p>
        <p>{PUBLIC_REPRESENTATIVE}</p>
      </div>

      <p className="text-sm leading-7 text-slate-600">
        技術的な対策の現状は
        <a className="underline hover:text-emerald-700" href="/security">セキュリティ</a>
        、個人情報の扱いは
        <a className="underline hover:text-emerald-700" href="/privacy">プライバシーポリシー</a>
        をご覧ください。
      </p>
    </PageContainer>
  );
}
