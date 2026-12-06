import { HOME_ADDITIONAL_LAW_REFORMS } from "@/lib/home/effect-first-data";
import type { HomeLatestAccidentNews } from "@/lib/home/home-accident-server";
import type { BriefingTopic } from "./today-safety-model";

const dateFormatter = new Intl.DateTimeFormat("ja-JP", {
  month: "numeric", day: "numeric", timeZone: "Asia/Tokyo",
});

export function todayBriefingTopics(today: string, news: HomeLatestAccidentNews): BriefingTopic[] {
  const items: BriefingTopic[] = [];
  const [latest, ...more] = news.status === "live" ? news.items : [];
  if (latest) items.push({
    id: latest.id, category: "死亡災害",
    title: latest.title,
    detail: dateFormatter.format(new Date(latest.publishedAt)) + "・" + latest.publisher,
    href: latest.href,
  });
  const recent = more[0];
  if (recent) items.push({
    id: recent.id, category: "話題の災害",
    title: recent.title,
    detail: dateFormatter.format(new Date(recent.publishedAt)) + "・" + recent.publisher,
    href: recent.href,
  });

  const atMidnight = (date: string) => Date.parse(date + "T00:00:00+09:00");
  const upcoming = HOME_ADDITIONAL_LAW_REFORMS.filter((rule) => rule.effectiveAt >= today)
    .sort((a, b) => a.effectiveAt.localeCompare(b.effectiveAt))[0];
  if (upcoming) {
    const days = (atMidnight(upcoming.effectiveAt) - atMidnight(today)) / 86_400_000;
    if (days <= 120) items.push({
      id: upcoming.id, category: "法改正", title: upcoming.title,
      detail: days === 0 ? "今日施行" : `施行まで あと${days}日`, href: upcoming.sourceUrl,
    });
  }

  const month = Number(today.slice(5, 7));
  if ([12, 1, 2, 3].includes(month)) items.push({
    id: "winter-accidents", category: "この時期に多い", detail: `${month}月`,
    title: "凍結した路面での転倒、換気が不十分な場所での一酸化炭素中毒",
    href: "https://jsite.mhlw.go.jp/hokkaido-roudoukyoku/hourei_seido_tetsuzuki/anzen_eisei/anzen-kankei/saigai/toukisaigaiboushi.html",
  });
  if (today >= "2026-12-01" && today <= "2027-01-15") items.push({
    id: "winter-campaign-2026", category: "安全の行事", detail: "12/1〜1/15",
    title: "年末年始無災害運動。休み前後の片付け・火の元・久しぶりの作業に注意",
    href: "https://www.jisha.or.jp/Portals/0/resources/campaign/musaigai/pdf/musaigai_youryou2026.pdf",
  });
  return items;
}
