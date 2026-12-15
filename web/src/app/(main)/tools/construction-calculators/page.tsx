import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import { WorkedExample } from "../../_components/worked-example";
import { ConstructionCalculatorDirectory } from "@/components/construction-calculators/construction-calculator-directory";
import { CALCULATOR_TASKS } from "@/data/construction-calculators/input-guide-copy";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, History } from "lucide-react";
import { JsonLd } from "@/components/json-ld";
import { PageContainer } from "@/components/layout";
import {
  CONSTRUCTION_CALCULATOR_HUB_PATH,
} from "@/data/construction-calculators/coming-soon";
import { constructionCalculatorRegistry } from "@/data/construction-calculators/formula-registry";
import { SITE_URL, withSiteOpenGraph, withSiteTwitter } from "@/lib/seo-metadata";

const TITLE = "建設計算ツール｜数量・勾配・座標をスマホで計算";
const DESCRIPTION =
  `コンクリート、土量、砕石、アスファルト、鉄筋、型枠、勾配、排水、縮尺・座標を計算する${PUBLIC_COMMERCE_PAUSED ? "" : "無料の"}建設実務ツール。入力値は端末内だけで扱います。`;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const query = await searchParams;
  const hasQuery = Object.keys(query).length > 0;
  return {
    title: TITLE,
    description: DESCRIPTION,
    alternates: { canonical: CONSTRUCTION_CALCULATOR_HUB_PATH },
    robots: hasQuery ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: withSiteOpenGraph(CONSTRUCTION_CALCULATOR_HUB_PATH, {
      title: TITLE,
      description: DESCRIPTION,
    }),
    twitter: withSiteTwitter({ title: TITLE, description: DESCRIPTION }),
  };
}

export default function ConstructionCalculatorsPage() {
  return (
    <PageContainer width="full" className="pb-20">
      <JsonLd
        schema={[
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "ホーム", item: SITE_URL },
              {
                "@type": "ListItem",
                position: 2,
                name: "建設計算ツール",
                item: `${SITE_URL}${CONSTRUCTION_CALCULATOR_HUB_PATH}`,
              },
            ],
          },
          {
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: "建設計算ツール",
            description: DESCRIPTION,
            url: `${SITE_URL}${CONSTRUCTION_CALCULATOR_HUB_PATH}`,
            applicationCategory: "BusinessApplication",
            operatingSystem: "Web",
            isAccessibleForFree: true,
            offers: { "@type": "Offer", price: 0, priceCurrency: "JPY" },
          },
        ]}
      />

      <header className="overflow-hidden rounded-[2rem] border-2 border-slate-900 bg-[#f4efe2] px-4 py-5 text-slate-950 shadow-[8px_8px_0_#047857] sm:px-8 lg:px-12 dark:border-slate-500 dark:bg-slate-900 dark:text-white">
        <h1 className="mt-2 max-w-4xl text-3xl font-black tracking-tight sm:text-4xl">
          建設計算ツール
        </h1>
        <p className="mt-4 max-w-3xl text-base font-semibold leading-7 text-slate-700 dark:text-slate-200 sm:text-lg">
          現場でよく使う数量・勾配・座標を、スマホですぐ計算します。
        </p>
        <div className="mt-6 flex flex-wrap gap-2 text-sm font-black">
          <span className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-slate-400 bg-white px-4 dark:bg-slate-950">
            <History className="h-5 w-5" aria-hidden="true" />履歴は端末内だけ
          </span>
        </div>
        <p className="mt-5 max-w-4xl rounded-xl border border-amber-500 bg-amber-50 p-3 text-sm font-bold leading-6 text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">
          数量等の概算を支援するツールです。構造設計、強度判定、安全可否判定、法令適合判定は行いません。
        </p>
      </header>

      <div>
        <section aria-labelledby="published-calculators" className="mt-6">
          <h2 id="published-calculators" className="mt-1 text-3xl font-black text-slate-950 dark:text-white">
            計算ツールを探す
          </h2>
          <ConstructionCalculatorDirectory items={constructionCalculatorRegistry.map(c=>({slug:c.slug,title:c.title,purpose:CALCULATOR_TASKS[c.slug]??c.purpose,category:c.category}))}/>

        </section>

        <WorkedExample
          title="図面から数値を拾うときの確認"
          example="長さを入力する前に、図面の寸法線が示す範囲と入力欄の単位を照合します。例えば、全体の長さと支点間の距離が併記されている場合は、選んだ計算式で使う区間に印を付けてから転記します。"
          question="手計算と結果が合わないときは？"
          answer="単位の換算、端数処理の順番、式の前提を順に比較します。差の理由が説明できるまでは数値を施工判断に使わず、図面の版と入力値を添えて担当者に確認します。"
        />

        {!PUBLIC_COMMERCE_PAUSED && (
          <section aria-labelledby="calculator-customize" className="mt-14 rounded-[2rem] border-2 border-emerald-700 bg-emerald-50 p-5 sm:p-8 dark:bg-emerald-950/30">
            <h2 id="calculator-customize" className="text-3xl font-black text-slate-950 dark:text-white">御社の計算式・帳票に合わせて作ります</h2>
            <p className="mt-3 max-w-4xl leading-7 text-slate-700 dark:text-slate-200">
              独自の計算式、社内係数、Excel計算書のWeb化、数量計算書、PDF・CSV、承認フロー、施工計画書・KY・API連携へ調整します。
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              {[
                ["計算ツールをカスタマイズ", "safety-efficiency"],
                ["Excel計算書をWeb化", "automation"],
                ["業務自動化を相談", "ai-utilization"],
              ].map(([label, type]) => (
                <Link key={label} href={`/services/automation?consultationType=${type}#consult-form`} prefetch={false} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-slate-950 px-4 py-3 font-black text-white hover:bg-slate-800 dark:bg-emerald-300 dark:text-slate-950">
                  {label} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </PageContainer>
  );
}
