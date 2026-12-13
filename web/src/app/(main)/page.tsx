import type { Metadata } from "next";
import { HomeLP } from "@/components/home/home-lp";
import { PageJsonLd } from "@/components/page-json-ld";
import {
  JsonLd,
  organizationSchema,
  webSiteSchema,
} from "@/components/json-ld";
import { ogImageUrl } from "@/lib/og-url";
import { withSiteOpenGraph, withSiteTwitter } from "@/lib/seo-metadata";
import { loadHomeLatestAccidentNews } from "@/lib/home/home-accident-server";

export const revalidate = 3_600;

const _title = "安全AIポータル｜現場の危険予知（KY）・労働安全の法令と事故事例";
const _desc =
  "職長や作業者、安全衛生担当者が、作業前の天気や警報を確認し、危険予知（KY）用紙を作成できます。法令・化学物質・労災事例の検索や、朝礼での問いかけ例も掲載しています。";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  title: { absolute: _title },
  description: _desc,
  keywords: [
    "安全AIポータル",
    "安全AI",
    "労働安全AI",
    "安全管理AI",
    "安全衛生AI",
  ],
  openGraph: withSiteOpenGraph("/", {
    title: { absolute: _title },
    description: _desc,
    images: [{ url: ogImageUrl("現場の危険予知（KY）・労働安全の法令と事故事例"), width: 1200, height: 630 }],
  }),
  twitter: withSiteTwitter({
    title: { absolute: _title },
    images: [ogImageUrl("現場の危険予知（KY）・労働安全の法令と事故事例")],
  }),
};

export default function HomePage() {
  const latestAccidentNews = loadHomeLatestAccidentNews();
  return (
    <div>
      <JsonLd schema={[organizationSchema(), webSiteSchema()]} />
      <PageJsonLd
        name={_title}
        description={_desc}
        path="/"
        hideVisibleBreadcrumb
      />
      <noscript>
        <nav
          aria-label="JavaScriptなしで利用できる機能"
          className="border-b border-amber-300 bg-amber-50 px-4 py-3 text-amber-950"
        >
          <p className="mx-auto max-w-7xl text-sm font-bold">
            事故速報と法改正速報はそのまま読めます。AIへの質問、化学物質のリスク判定、横断検索、地域の変更にはJavaScriptが必要です。
          </p>
          <ul className="mx-auto mt-2 flex max-w-7xl flex-wrap gap-x-4 gap-y-2 text-sm font-black underline underline-offset-4">
            <li>
              <a href="/chatbot">安衛法AI</a>
            </li>
            <li>
              <a href="/chemical-ra">化学物質RA</a>
            </li>
            <li>
              <a href="/accident-news">労災事故速報</a>
            </li>
            <li>
              <a href="/laws">法改正速報</a>
            </li>
          </ul>
        </nav>
      </noscript>
      <HomeLP latestNews={latestAccidentNews} />
    </div>
  );
}
