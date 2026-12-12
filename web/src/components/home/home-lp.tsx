import { Suspense, use } from "react";
import Image from "next/image";
import Link from "next/link";
import { Camera, ChevronRight, Mic, Pencil, Search, Sun } from "lucide-react";
import { SafetyGuideLinks } from "@/components/safety-guide-links";
import { HOME_FEATURED_LAW_REFORM } from "@/lib/home/effect-first-data";
import type { HomeLatestAccidentNews } from "@/lib/home/home-accident-server";
import { homeFrontPageClasses as styles, homeFrontPageCss } from "./home-front-page-critical-css";

const modes = [
  { id: "photo", label: "写真から", icon: Camera },
  { id: "text", label: "文章から", icon: Pencil },
  { id: "voice", label: "声で", icon: Mic },
] as const;

const strengths = [
  { id: "law-chat", href: "/chatbot", words: ["法律を", "AIに聞く"], description: "条文と出典つきで答える", mascot: "mascot-law-reading" },
  { id: "chemical-ra", href: "/chemical-ra", words: ["化学物質の", "危険を調べる"], description: "リスクアセスメントまで", mascot: "mascot-chemical-lab" },
  { id: "accidents", href: "/fatal-accidents", words: ["事故の例を", "さがす"], description: "朝礼の話題に使える", mascot: "mascot-detective" },
] as const;

const dateFormatter = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo", year: "numeric", month: "numeric", day: "numeric",
});

type HomeProps = { latestNews: HomeLatestAccidentNews | Promise<HomeLatestAccidentNews> };

function AccidentCard({ latestNews }: HomeProps) {
  const news = latestNews instanceof Promise ? use(latestNews) : latestNews;
  const report = news.status === "live" ? news.items[0] : undefined;
  return (
    <>
      {report && (
        <div className={styles.chips}>
          <time dateTime={report.publishedAt}>{dateFormatter.format(new Date(report.publishedAt))}</time>
          <span>{report.publisher}</span><span className={styles.unverified}>原因未確認</span>
        </div>
      )}
      {report
        ? <h3><a href={report.href}>{report.title}</a></h3>
        : <p>直近の報道を取得できませんでした。</p>}
    </>
  );
}

export function HomeLP({ latestNews }: HomeProps) {
  const reform = HOME_FEATURED_LAW_REFORM;

  return (
    <div className={styles.root} data-home-lp>
      <style data-home-lp-critical>{homeFrontPageCss}</style>
      <section className={styles.hero} aria-labelledby="home-lp-title">
        <div className={styles.wrap}>
          <div className={styles.heroHeading}>
            <div><p>きょうの作業の前に</p><h1 id="home-lp-title">朝礼・作業前</h1></div>
            <Image src="/mascot/mascot-salute.webp" alt="" width={110} height={110} sizes="(min-width: 768px) 110px, 76px" loading="eager" decoding="async" />
          </div>
          <div className={styles.shiftTools}>
            <div className={styles.ky} data-primary-action="true">
              <h2>KYを作る</h2>
              <p>写真・文章・声から、危険と対策の候補を出します。選ぶだけでKY用紙になります。</p>
              <nav className={styles.modes} aria-label="KYを作る">
                {modes.map(({ id, label, icon: Icon }) => (
                  <Link key={id} href={`/ky?mode=${id}`} prefetch={false}>
                    <Icon aria-hidden="true" />{label}
                  </Link>
                ))}
              </nav>
              <p className={styles.free}>文章・声はログイン不要。写真は無料で1日1回（ログイン）</p>
            </div>
            <Link href="/risk" prefetch={false} className={styles.risk}>
              <Sun aria-hidden="true" />
              <span><strong>今日の安全</strong><small>天気・熱中症・警報</small></span>
            </Link>
          </div>
        </div>
      </section>
      <section id="tools" aria-labelledby="home-search-heading" className={`${styles.wrap} ${styles.research}`}>
        <h2 id="home-search-heading">調べる</h2>
        <form role="search" aria-labelledby="home-search-heading" action="/search" method="get" className={styles.search}>
          <Search size={22} aria-hidden="true" />
          <label htmlFor="home-search" className="sr-only">法令・化学物質・事故をまとめて検索</label>
          <input id="home-search" name="q" type="search" placeholder="法令・化学物質・事故をまとめて検索" maxLength={160} />
          <button type="submit">検索</button>
        </form>
        <nav data-home-strengths className={styles.strengths} aria-label="主な機能">
          {strengths.map(({ id, href, words, description, mascot }) => (
            <Link key={href} data-home-strength={id} aria-label={words.join("")} href={href} prefetch={false}>
              <Image src={`/mascot/${mascot}.webp`} alt="" width={92} height={92} sizes="(min-width: 1100px) 92px, 56px" />
              <span><strong>{words.map((word) => <span key={word}>{word}</span>)}</strong><small>{description}</small></span>
            </Link>
          ))}
        </nav>
      </section>
      <section className={styles.news} aria-labelledby="home-news-heading">
        <div className={styles.wrap}>
          <div className={styles.newsHeading}>
            <Image src="/mascot/mascot-news-read.webp" alt="" width={52} height={52} sizes="(min-width: 768px) 52px, 38px" />
            <h2 id="home-news-heading">最新の安全情報</h2>
          </div>
          <div className={styles.newsGrid}>
            <article data-lp-news="accident">
              <div className={styles.chips}>
                <Link href="/accident-news" className={styles.accidentTag} prefetch={false}>事故速報</Link>
              </div>
              <Suspense fallback={<p role="status">直近の報道は「事故速報」からご確認ください。</p>}>
                <AccidentCard latestNews={latestNews} />
              </Suspense>
            </article>
            <article data-lp-news="law">
              <div className={styles.chips}>
                <Link href="/laws" className={styles.lawTag} prefetch={false}>注目の法改正</Link>
                <span>施行 <time dateTime={reform.effectiveAt}>{dateFormatter.format(new Date(reform.effectiveAt))}</time></span>
                <a href={reform.sourceUrl} className={styles.source} title={reform.sourceLabel}>一次資料あり</a>
              </div>
              <h3><Link href={`/laws#${reform.id}`} prefetch={false}>{reform.title}</Link></h3>
            </article>
          </div>
        </div>
      </section>
      <div className={`${styles.wrap} ${styles.guides}`}>
        <SafetyGuideLinks compact />
        <Link className={styles.features} href="/features" prefetch={false}>すべての機能を見る <ChevronRight aria-hidden="true" size={18} /></Link>
      </div>
    </div>
  );
}
