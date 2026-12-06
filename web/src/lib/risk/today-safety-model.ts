export const JMA_WARNING = "https://www.jma.go.jp/bosai/warning/";
export const JMA_PROBABILITY = "https://www.jma.go.jp/bosai/probability/";
export const JMA_EARTHQUAKE = "https://www.jma.go.jp/bosai/map.html#contents=earthquake_map";
export const TEMPERATURE_CHANGE = 6;
export const TODAY_TOPIC_COOKIE = "today-safety-topic";

export type SafetyLevel = "normal" | "caution" | "review";
export const safetyLabels: Record<SafetyLevel, string> = {
  normal: "平常", caution: "注意", review: "中止を検討",
};

export type SafetyDay = { date: string; overview: string; high: number; low: number; wind: number; rain: number; sunset: string };
export type BriefingTopic = { id: string; category: string; detail?: string; title: string; href: string };
export function shuffleTopics(topics: BriefingTopic[], lastFirst: string | undefined): BriefingTopic[] {
  const items = [...topics];
  for (let index = items.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [items[index], items[other]] = [items[other], items[index]];
  }
  if (items.length > 1 && items[0].id === lastFirst) items.push(items.shift()!);
  return items;
}

export type WarningSummary = { level: SafetyLevel; names: string[]; dry: boolean; rainEndedAt: string | null; reportAt: string };
export type EarlyRisk = { date: string; type: string; level: "中" | "高" };
export type StrongQuake = { occurredAt: string; intensity: string };
export type TodaySafetyData = {
  areaId: string;
  days: SafetyDay[] | null;
  forecastAt: string | null;
  warning: WarningSummary | null;
  early: { risks: EarlyRisk[]; reportAt: string } | null;
  quake: { event: StrongQuake | null; retrievedAt: string } | null;
  warningScope: string | null;
  retrievedAt: string;
};

export function heatSeason(date: string): boolean {
  const monthDay = date.slice(5);
  if (date.startsWith("2026-")) return monthDay >= "04-22" && monthDay <= "10-21";
  // 2026年以外は、春〜秋に実際の提供状況を確認する。
  return monthDay >= "04" && monthDay < "11";
}
