import "server-only";
import { createHash } from "node:crypto";
import { unstable_cache } from "next/cache";
import { fetchLaborTrendItems } from "@/lib/signage/parse-labor-rss";
import {
  selectHomeLatestAccidentReports,
  type HomeLatestAccidentReport,
} from "@/lib/home/latest-accident-news";
import {
  classifyHomeAccidentType,
  classifyHomeAccidentWork,
  type HomeAccidentType,
  type HomeAccidentWorkCategory,
} from "@/lib/home/home-accident-context";

export type HomeLatestAccidentPublicReport = HomeLatestAccidentReport & {
  publicId: string;
  contextAccidentType: HomeAccidentType;
  contextWorkCategory: HomeAccidentWorkCategory;
};

type EmptyReason = "no-headlines" | "no-match";

export type HomeLatestAccidentNews = {
  status: "live" | "unavailable";
  emptyReason?: EmptyReason;
  checkedAt: string;
  items: HomeLatestAccidentPublicReport[];
  sourceLabel: string;
  sourceUrl: string;
  message: string;
};

function publicReport(report: HomeLatestAccidentReport): HomeLatestAccidentPublicReport {
  const publicId = `rpt-${createHash("sha256")
    .update(`${report.publishedAt}\n${report.href}\n${report.id}`, "utf8")
    .digest("hex")
    .slice(0, 16)}`;
  return {
    ...report,
    publicId,
    contextAccidentType: classifyHomeAccidentType(report.accidentType),
    contextWorkCategory: classifyHomeAccidentWork(report.industry),
  };
}

const newsSource = {
  sourceLabel: "GoogleニュースRSS（各報道媒体の見出し）",
  sourceUrl: "https://news.google.com/",
};

function unavailableNews(checkedAt: string, reason: EmptyReason): HomeLatestAccidentNews {
  return {
    status: "unavailable",
    emptyReason: reason,
    checkedAt,
    items: [],
    ...newsSource,
    message: reason === "no-match"
      ? "取得した見出しに掲載条件に合う記事がありませんでした。事故の有無は判断できません。"
      : "報道RSSから見出しを取得できませんでした。事故の有無は判断できません。",
  };
}

const loadCached = unstable_cache(
  async (): Promise<HomeLatestAccidentNews> => {
    const nowMs = Date.now();
    const checkedAt = new Date(nowMs).toISOString();
    const items = await fetchLaborTrendItems(40, nowMs);
    if (!items.length) return unavailableNews(checkedAt, "no-headlines");
    // The dedicated accident-news page needs enough current reports to be useful.
    // Homepage consumers already slice this collection, so keeping one cached
    // server-side source avoids a second RSS request while preserving their layout.
    const selected = selectHomeLatestAccidentReports(items, nowMs, 10).map(
      publicReport,
    );
    if (!selected.length) return unavailableNews(checkedAt, "no-match");
    return {
      status: "live",
      checkedAt,
      items: selected,
      ...newsSource,
      message: "公表日時順。報道見出しであり、行政・捜査機関による事故確定情報ではありません。",
    };
  },
  ["home-latest-accident-news-domestic-fatal-v6"],
  { revalidate: 3_600 },
);

export async function loadHomeLatestAccidentNews(): Promise<HomeLatestAccidentNews> {
  try {
    return await loadCached();
  } catch {
    return unavailableNews(new Date().toISOString(), "no-headlines");
  }
}
