import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import type { Metadata } from "next";
import { ChevronDown, Rss } from "lucide-react";
import { PageContainer } from "@/components/layout";
import { PageJsonLd } from "@/components/page-json-ld";
import { ogImageUrl } from "@/lib/og-url";
import { buildNewsHubItems, getNewsHubMeta } from "@/lib/news-hub";
import { WhatsNewClient } from "./whats-new-client";

const feeds = [
  ["/feed/news.xml", "新着すべて"],
  ["/feed/law-revisions.xml", "法改正"],
  ["/feed/accident-reports.xml", "事故速報"],
  ["/feed/serious-cases.xml", "重大災害事例"],
] as const;

export const metadata: Metadata = {
  title: PUBLIC_COMMERCE_PAUSED ? "新着情報ハブ｜法改正・事故速報・通達を一元表示（登録不要）" : "新着情報ハブ｜法改正・事故速報・通達を一元表示（無料・登録不要）",
  description:
    "労働安全衛生の「いま」を1画面で。法改正（施行前/施行済）・労災の月次速報・厚労省通達・関連報道を新着順に一元表示。すべて出典リンク付き、登録不要で閲覧可。RSS購読にも対応。",
  alternates: { canonical: "/whats-new" },
  openGraph: {
    title: "新着情報ハブ｜法改正・事故速報・通達を一元表示",
    description: `法改正・労災速報・通達・報道を新着順に一元表示。出典リンク付き${PUBLIC_COMMERCE_PAUSED ? "" : "・無料"}・登録不要。RSS対応。`,
    images: [{ url: ogImageUrl("新着情報ハブ｜法改正・事故速報・通達"), width: 1200, height: 630 }],
  },
};

// ISR: 既存ETL（月次速報・e-Gov法改正・報道feed）の更新を日次で反映
export const revalidate = 86400;

export default function WhatsNewPage() {
  const items = buildNewsHubItems();
  const meta = getNewsHubMeta();

  return (
    <PageContainer width="wide">
      <PageJsonLd
        name="新着情報ハブ｜法改正・事故速報・通達"
        description={`労働安全衛生の法改正・労災速報・通達・報道を新着順に一元表示。出典リンク付き${PUBLIC_COMMERCE_PAUSED ? "" : "・無料"}・登録不要。`}
        path="/whats-new"
      />
      <h1 className="mb-3 text-2xl font-black tracking-tight text-slate-950 dark:text-white sm:text-4xl">新着を確認</h1>
      <WhatsNewClient items={items} />
      <details className="group mt-4 rounded-lg border border-slate-200 px-3 text-xs text-portal-muted">
        <summary className="ui-press flex min-h-11 cursor-pointer items-center justify-between gap-2 text-sm font-bold">
          数え方と出典
          <ChevronDown aria-hidden="true" className="h-4 w-4 group-open:rotate-180 motion-safe:transition-transform" />
        </summary>
        <div className="ui-reveal space-y-2 border-t border-slate-200 py-3 group-not-open:[animation-name:none]">
          <p>新着は前回閲覧以降、初回は直近30日。将来の施行日は対象外です。</p>
          <p>出典：e-Gov法令検索（現行法令）、厚生労働省・国土交通省等の公開情報、報道各社</p>
          <dl>
            {([
              ["法改正の最終取得", meta.lawRevisionsFetchedAt],
              ["事故速報の最終確認", meta.accidentSokuhouFetchedAt],
              ["報道の最終更新", meta.newsFeedUpdatedAt],
            ] as const).map(([label, date]) => date && (
              <div className="flex gap-2" key={label}>
                <dt>{label}</dt>
                <dd><time dateTime={date}>{new Date(date).toLocaleDateString("ja-JP", { timeZone: "Asia/Tokyo" })}</time></dd>
              </div>
            ))}
          </dl>
          <p>法改正の適用・個別対応は公式情報で確認してください。</p>
          <div className="flex flex-wrap gap-x-4">
            {feeds.map(([href, label]) => (
              <a key={href} href={href} className="inline-flex min-h-11 items-center gap-1 font-semibold text-orange-700 ui-press hover:underline">
                <Rss className="h-3.5 w-3.5" aria-hidden="true" />{label}（RSS）
              </a>
            ))}
          </div>
        </div>
      </details>
    </PageContainer>
  );
}
