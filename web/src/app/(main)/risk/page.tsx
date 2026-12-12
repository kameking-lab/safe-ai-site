import type { Metadata } from "next";
import { cookies } from "next/headers";
import { TodaySafetyDashboard } from "@/components/risk/today-safety-dashboard";
import { todaySafetyCss } from "@/components/risk/today-safety-critical-css";
import { jstDateTimeParts } from "@/lib/ky/zero-friction-types";
import { loadHomeLatestAccidentNews } from "@/lib/home/home-accident-server";
import { todayBriefingTopics } from "@/lib/risk/today-briefing";
import { TODAY_TOPIC_COOKIE, shuffleTopics } from "@/lib/risk/today-safety-model";
import { ogImageUrl } from "@/lib/og-url";
import { PageJsonLd } from "@/components/page-json-ld";
import { isCanonicalAreaId } from "@/lib/area/official-area-resolver";

const _title = "今日の安全｜天気・熱中症・警報";
const _desc = "現場の天気、警報と早期注意情報、風・雨、熱中症の目安を確認。1週間の変化や最近の安全情報も読めます。";

type SearchParams = Record<string, string | string[] | undefined>;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}): Promise<Metadata> {
  const params = await searchParams;
  const hasVariant = Object.keys(params).length > 0;
  return {
    alternates: { canonical: "/risk" },
    title: _title,
    description: _desc,
    referrer: hasVariant ? "no-referrer" : undefined,
    robots: hasVariant
      ? {
          index: false,
          follow: true,
          noarchive: true,
          googleBot: { index: false, follow: true, noarchive: true },
        }
      : undefined,
    openGraph: {
      title: `${_title}`,
      description: _desc,
      images: [{ url: ogImageUrl(_title, _desc), width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      images: [ogImageUrl(_title, _desc)],
    },
  };
}

export default async function RiskPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const areaParam = typeof params.area === "string" ? params.area : null;
  const initialAreaId = isCanonicalAreaId(areaParam) ? areaParam : null;
  const today = jstDateTimeParts().date;
  const [news, cookieStore] = await Promise.all([loadHomeLatestAccidentNews(), cookies()]);
  const topics = shuffleTopics(todayBriefingTopics(today, news), cookieStore.get(TODAY_TOPIC_COOKIE)?.value);
  return (
    <>
      <style>{todaySafetyCss}</style>
      <PageJsonLd name="今日の安全" description={_desc} path="/risk" hideVisibleBreadcrumb />
      <div className="mx-auto max-w-4xl px-4 py-5 sm:px-6">
        <h1 className="mb-4 text-2xl font-black text-slate-950 sm:text-3xl dark:text-slate-100">今日の安全</h1>
        <TodaySafetyDashboard
          key={topics.map(({ id }) => id).join(",")}
          initialAreaId={initialAreaId}
          topics={topics}
          today={today}
        />
        <section className="mx-auto my-6 max-w-3xl space-y-3 px-4 text-base leading-7 print:hidden">
          <h2 className="text-xl font-bold">天気の変化を作業の判断に使う</h2>
          <p>選択した地域と情報の時刻を確認し、雨や風が変わる時間帯を工程表に重ねます。条件が変わる前に、誰が現地の状況を確認し、班に伝えるか決めます。</p>
          <p>午後に屋外で長い資材を運ぶ場合は、朝の予報に加え、搬入直前にも通路や建物の間での風の状況を確かめます。変更時の連絡先も朝礼で共有します。</p>
          <details>
            <summary className="min-h-11 cursor-pointer py-2 font-bold">警報が出ていなければ作業できる？</summary>
            <p>警報の有無だけでは個々の作業の可否は決まりません。現地の測定結果、機器の使用条件、現場の中止基準を責任者と照合します。</p>
          </details>
        </section>
        <noscript>
          <style>{`[data-risk-client-controls] { display: none !important; }`}</style>
          <nav aria-label="JavaScriptなしで確認できる情報" className="flex flex-wrap gap-x-5 text-sm font-bold">
            <a href="/signage" className="inline-flex min-h-11 items-center underline">現場の掲示画面を開く</a>
            <a href="https://www.jma.go.jp/bosai/warning/" className="inline-flex min-h-11 items-center underline">気象庁の警報を確認</a>
          </nav>
        </noscript>
      </div>
    </>
  );
}
