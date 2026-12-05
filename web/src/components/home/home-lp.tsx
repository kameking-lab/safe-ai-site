import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, ClipboardList, CloudRain, Monitor, Thermometer } from "lucide-react";
import { SafetyGuideLinks } from "@/components/safety-guide-links";
import { HOME_FEATURED_LAW_REFORM } from "@/lib/home/effect-first-data";
import type { AutomationConsultAvailability } from "@/lib/automation-consult/availability";
import type { HomeLatestAccidentNews } from "@/lib/home/home-accident-server";
import { homeLpClasses as styles } from "./home-lp-classes";
import { homeLpCriticalCss } from "./home-lp-critical-css";

const strengths = [
  { id: "law-chat", href: "/chatbot", words: ["法律を", "AIに聞く"], mascot: "/mascot/mascot-law-reading.webp" },
  { id: "chemical-ra", href: "/chemical-ra", words: ["化学物質の", "危険を調べる"], mascot: "/mascot/mascot-chemical-lab.webp" },
  { id: "accidents", href: "/fatal-accidents", words: ["事故の例を", "さがす"], mascot: "/mascot/mascot-detective.webp" },
  { id: "law-updates", href: "/laws", words: ["法改正を", "見る"], mascot: "/mascot/mascot-news-read.webp" },
] as const;

const shiftTools = [
  { href: "/ky/paper", label: "危険予知（KY）用紙", icon: ClipboardList },
  { href: "/risk", label: "今日の安全", icon: CloudRain },
  { href: "/heat-illness-prevention", label: "熱中症対策", icon: Thermometer },
  { href: "/signage", label: "現場の掲示画面", icon: Monitor },
] as const;

const tools = [
  { href: "/chemical-database", label: "化学物質検索" },
  { href: "/law-search", label: "法令検索" },
  { href: "/accident-news", label: "労災事故速報" },
  { href: "/accidents-analytics", label: "事故統計" },
  { href: "/tools/construction-calculators", label: "建設計算ツール" },
  { href: "/goods", label: "保護具の選び方" },
  { href: "/training/safety-seminars", label: "安全研修スライド" },
  { href: "/materials/safety-images", label: "現場安全看板" },
] as const;

const wrap = "mx-auto max-w-[1280px] px-5 lg:px-10";
const focus = "focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[#638332]";
const quietLink = `ui-press inline-flex min-h-11 min-w-11 items-center gap-2 underline underline-offset-4 ${focus}`;
const toolLink = `${styles.tool} ui-press flex min-h-11 min-w-0 items-center gap-2 rounded-lg border px-3 py-2 text-sm font-bold ${focus}`;
const dateFormatter = new Intl.DateTimeFormat("ja-JP", { timeZone: "Asia/Tokyo", year: "numeric", month: "2-digit", day: "2-digit" });

export function HomeLP({ availability, latestNews }: { availability: AutomationConsultAvailability; latestNews: HomeLatestAccidentNews }) {
  const reform = HOME_FEATURED_LAW_REFORM;
  const report = latestNews.status === "live" ? latestNews.items[0] : undefined;
  const consultHref = availability.webFormEnabled === true
    ? "/services/automation#consult-form"
    : availability.contactMode === "mail_client"
      ? "/contact/automation-email"
      : "/services/automation";

  return (
    <div data-home-lp className={styles.root}>
      <style data-home-lp-critical>{homeLpCriticalCss}</style>
      <section aria-labelledby="home-lp-title" className={`${styles.hero} py-5 lg:py-8`}>
        <div className={`${wrap} relative`}>
          <h1 id="home-lp-title" className="mb-3 text-2xl font-bold lg:text-3xl">現場の道具</h1>
          <nav aria-label="主な機能" data-home-strengths className="grid grid-cols-2 gap-2 lg:grid-cols-4 lg:gap-4">
            <Link href="/ky/photo" prefetch={false} data-home-strength="photo-ky" data-primary-action="true" className={`ui-press col-span-full flex min-h-20 items-center gap-4 rounded-xl bg-emerald-900 px-5 py-3 text-white ${focus}`}>
              <ClipboardList aria-hidden="true" />
              <span><strong className="block text-lg">写真から危険予知を作る</strong><span className="text-sm">無料は1日1回・ログインが必要</span></span>
              <ArrowUpRight className="ml-auto" aria-hidden="true" />
            </Link>
            {strengths.map(({ id, href, words, mascot }) => (
              <Link
                key={id}
                href={href}
                prefetch={false}
                aria-label={words.join("")}
                data-home-strength={id}
                className={`${styles.primary} ui-press flex min-h-28 flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-center ${focus}`}
              >
                <Image src={mascot} alt="" width={56} height={56} className="size-12 shrink-0 object-contain" />
                <strong className="text-lg leading-tight lg:text-xl">{words.map((word) => <span key={word} className="inline-block">{word}</span>)}</strong>
              </Link>
            ))}
          </nav>
        </div>
      </section>
      <section id="tools" aria-labelledby="home-tools-heading" className={`${wrap} py-4 lg:py-6`}>
        <h2 id="home-tools-heading">朝礼・作業前</h2>
        <nav aria-labelledby="home-tools-heading" className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-4">
          {shiftTools.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} prefetch={false} className={toolLink}>
              <Icon size={17} className="shrink-0" aria-hidden="true" />
              {label}
            </Link>
          ))}
        </nav>
        <h2 id="home-research-heading">資料・検索</h2>
        <nav aria-labelledby="home-research-heading" className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-4">
          {tools.map(({ href, label }) => (
            <Link key={href} href={href} prefetch={false} data-lp-tool className={toolLink}>{label}</Link>
          ))}
          <Link href="/features" prefetch={false} className={toolLink}>全機能を見る</Link>
        </nav>
        <SafetyGuideLinks />
      </section>
      <section id="consult" aria-labelledby="home-consult-heading" className={`${wrap} ${styles.consult} border-y py-4 lg:py-6`}>
        <h2 id="home-consult-heading">業務自動化の相談</h2>
        <p className="mt-2 text-sm" data-consult-mode={availability.contactMode ?? "unavailable"}>
          {availability.label}{availability.contactMode === "mail_client" ? "（メールアプリを使います）" : ""}
        </p>
        <p className="mt-1 text-sm">初回30分の相談は無料。業務自動化は税込33,000円から。対応範囲と総額は事前見積り。</p>
        <Link href={consultHref} prefetch={false} className={quietLink}>
          {availability.accepting ? "自動化について相談する" : "料金・受付状況を見る"}
          <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </section>
      <section aria-labelledby="home-news-heading" className={`${wrap} py-4 lg:py-6`}>
        <h2 id="home-news-heading" className="text-2xl font-bold">最新情報</h2>
        <div className="mt-3 grid gap-5 md:grid-cols-2">
          <article data-lp-news="law" className={`${styles.news} border-t pt-5`}>
            <p className="text-sm">法改正 · 施行日 <time dateTime={reform.effectiveAt}>{reform.effectiveAt}</time></p>
            <h3 className="mt-3 text-lg font-bold leading-relaxed"><Link href={`/laws#${reform.id}`} className={quietLink}>{reform.title}</Link></h3>
            <p className="mt-3 text-sm leading-7">{reform.target}</p>
            <p className="mt-3 text-sm leading-7">{reform.sourceState} · 確認時点の状態：{reform.status} · 確認日 <time dateTime={reform.checkedAt}>{reform.checkedAt}</time></p>
            <a href={reform.sourceUrl} className={`${quietLink} text-sm`}>{reform.sourceLabel}</a>
            <div><Link href="/laws" className={`${quietLink} text-sm`}>法改正の一覧を見る</Link></div>
          </article>
          <article data-lp-news="accident" className={`${styles.news} border-t pt-5`}>
            <p className="text-sm">労災事故速報 · 報道見出し・原因未確認</p>
            {report ? <><h3 className="mt-3 text-lg font-bold leading-relaxed"><a href={report.href} className={quietLink}>{report.title}</a></h3><p className="mt-3 text-sm leading-7"><time dateTime={report.publishedAt}>{dateFormatter.format(new Date(report.publishedAt))}</time> · {report.publisher}</p></> : <p className="mt-3 leading-7">直近の報道は現在取得できません。事故がなかったことを示すものではありません。</p>}
            <p className="mt-3 text-sm leading-7">出典：{latestNews.sourceLabel} · {latestNews.checkedAt ? <>確認日 <time dateTime={latestNews.checkedAt}>{dateFormatter.format(new Date(latestNews.checkedAt))}</time></> : "確認日未取得"}</p>
            <Link href="/accident-news" className={`${quietLink} text-sm`}>事故速報の一覧を見る</Link>
          </article>
        </div>
      </section>

      <aside className={styles.quality}><p>AIは調べ物や整理を補助します。大切な判断は、一次資料と現場条件を確認して行ってください。</p><nav aria-label="利用と品質について" className="mt-2 flex flex-wrap gap-x-6"><Link href="/about/project-story" className={quietLink}>このサイトについて</Link><Link href="/about/quality" className={quietLink}>品質について</Link><Link href="/about/data-sources" className={quietLink}>出典について</Link><Link href="/about/usage-notes" className={quietLink}>利用上の注意</Link></nav></aside>
    </div>
  );
}
