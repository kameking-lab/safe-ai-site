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

const roles = [
  ["/for/construction", "職長・現場代理人", "KYと工程打合せ"],
  ["/for/solo", "一人親方", "単独作業前の確認"],
  ["/for/manager", "安全衛生担当者", "点検・委員会の記録"],
  ["/for/consultant", "専門家・支援者", "法令・通達の調査"],
] as const;

const strengths = [
  { id: "law-chat", href: "/chatbot", words: ["法律を", "AIに聞く"], description: "回答の根拠を条文で確認", mascot: "mascot-law-reading" },
  { id: "chemical-ra", href: "/chemical-ra", words: ["化学物質の", "危険を調べる"], description: "作業条件に応じた低減策を検討", mascot: "mascot-chemical-lab" },
  { id: "accidents", href: "/fatal-accidents", words: ["事故の例を", "さがす"], description: "死亡災害と自分の作業を比較", mascot: "mascot-detective" },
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
          <span>記事公表 <time dateTime={report.publishedAt}>{dateFormatter.format(new Date(report.publishedAt))}</time></span>
          <span>{report.publisher}</span><span className={styles.unverified}>原因未確認</span>
        </div>
      )}
      {report
        ? <h3><a href={report.href}>{report.title}</a></h3>
        : <p>
            {news.emptyReason === "no-match"
              ? "掲載条件に合う記事を取得できませんでした。"
              : "直近の報道を取得できませんでした。"}
            <span>事故の有無は判断できません。</span>
          </p>}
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
            <div>
              <p>職長・作業者・安全衛生担当者向けの労働安全情報</p>
              <h1 id="home-lp-title">朝礼・作業前</h1>
              <p>天気を確認し、危険予知（KY）用紙を作成。法令や労災事例も調べられます。</p>
            </div>
            <Image src="/mascot/mascot-salute.webp" alt="" width={110} height={110} sizes="(min-width: 768px) 110px, 76px" loading="eager" decoding="async" />
          </div>
          <div className={styles.shiftTools}>
            <div className={styles.ky} data-primary-action="true">
              <h2>KYを作る</h2>
              <p>作業内容を入力し、危険と対策の候補から現場に合うものを選びます。</p>
              <nav className={styles.modes} aria-label="KYを作る">
                {modes.map(({ id, label, icon: Icon }) => (
                  <Link key={id} href={`/ky?mode=${id}`} prefetch={false}>
                    <Icon aria-hidden="true" />{label}
                  </Link>
                ))}
              </nav>
              <p className={styles.free}>写真の利用にはログインが必要です。</p>
            </div>
            <Link href="/risk" prefetch={false} className={styles.risk}>
              <Sun aria-hidden="true" />
              <span><strong>今日の安全</strong><small>地域を選んで天気・警報・暑さを確認</small></span>
            </Link>
          </div>
        </div>
      </section>
      <section id="tools" aria-labelledby="home-search-heading" className={`${styles.wrap} ${styles.research}`}>
        <h2 id="home-search-heading">調べる</h2>
        <label htmlFor="home-search" className={styles.scope}>法令・化学物質・事故・機能名で検索</label>
        <form role="search" aria-labelledby="home-search-heading" action="/search" method="get" className={styles.search}>
          <Search size={22} aria-hidden="true" />
          <input id="home-search" name="q" type="search" aria-describedby="home-search-note" placeholder="例　足場、トルエン" maxLength={160} />
          <button type="submit">検索</button>
        </form>
        <p id="home-search-note" className={`${styles.scope} mt-1`}>検索語はURLに残ります。個人名や現場名は入力しないでください。</p>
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
            <h2 id="home-news-heading">事故報道と法改正</h2>
          </div>
          <div className={styles.newsGrid}>
            <article data-lp-news="accident">
              <div className={styles.chips}>
                <Link href="/accident-news" className={styles.accidentTag} prefetch={false}>事故速報</Link>
              </div>
              <Suspense fallback={
                <p role="status">
                  <noscript>JavaScriptが無効なため、この欄では最新の報道を取得できません。事故の有無は判断できません。</noscript>
                  直近の報道は「事故速報」からご確認ください。
                </p>
              }>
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
      <div className={`${styles.wrap} ${styles.paths}`}>
        <div className={styles.example}>
          <div>
            <h2>朝礼での問いかけ例｜資材の搬入</h2>
            <p>「トラックが入るとき、運転席から人が見えなくなるのはどこですか？」</p>
            <p>現場の図で車両と人の通り道を指し、交わる場所と誘導の担当者を確認してから、KY用紙に記録します。</p>
          </div>
          <Link href="/quick" prefetch={false}>朝礼の準備に進む <ChevronRight aria-hidden="true" /></Link>
        </div>
        <h2 id="home-roles">役割から探す</h2>
        <nav aria-labelledby="home-roles">
          {roles.map(([href, role, task]) => (
            <Link key={href} href={href} prefetch={false}>
              <span>{role}<small>{task}</small></span><ChevronRight aria-hidden="true" />
            </Link>
          ))}
        </nav>
      </div>
      <div className={`${styles.wrap} ${styles.guides}`}>
        <SafetyGuideLinks compact />
        <Link className={styles.features} href="/features" prefetch={false}>すべての機能を見る <ChevronRight aria-hidden="true" size={18} /></Link>
      </div>
    </div>
  );
}
