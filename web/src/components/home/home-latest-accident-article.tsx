"use client";

import Link from "next/link";
import type { HomeLatestAccidentNews } from "@/lib/home/home-accident-server";
import { useLatestAccidentNews } from "@/lib/home/use-latest-accident-news";
import { homeFrontPageClasses as styles } from "./home-front-page-critical-css";

const dateFormatter = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo", year: "numeric", month: "numeric", day: "numeric",
});

/** Latest report card. Client-side so the iOS app (static export) can show the live headline. */
export function HomeLatestAccidentArticle({ latestNews: initial }: { latestNews: HomeLatestAccidentNews }) {
  const latestNews = useLatestAccidentNews(initial);
  const report = latestNews.status === "live" ? latestNews.items[0] : undefined;
  return (
            <article data-lp-news="accident">
              <div className={styles.chips}>
                <Link href="/accident-news" className={styles.accidentTag} prefetch={false}>事故速報</Link>
                {report && <>
                  <time dateTime={report.publishedAt}>{dateFormatter.format(new Date(report.publishedAt))}</time>
                  <span>{report.publisher}</span><span className={styles.unverified}>原因未確認</span>
                </>}
              </div>
              {report
                ? <h3><a href={report.href}>{report.title}</a></h3>
                : <p>直近の報道を取得できませんでした。</p>}
            </article>
  );
}
