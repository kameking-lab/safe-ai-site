import type { MhlwNotice } from "@/data/mhlw-notices";

export const NOTICE_CATEGORY_LABELS: Record<string, string> = {
  general: "一般",
  chemicals: "化学物質",
  "heat-stroke": "熱中症",
  asbestos: "石綿",
  "mental-health": "メンタルヘルス",
  "health-checkup": "健康診断",
  construction: "建設業",
  forestry: "林業",
  dust: "粉じん・じん肺",
  radiation: "電離放射線",
  "noise-vibration": "騒音・振動",
  smoking: "受動喫煙",
  "foreign-workers": "外国人労働者",
  "aged-workers": "高年齢労働者",
  freelance: "フリーランス・一人親方",
  "infectious-disease": "感染症",
  training: "教育",
  "risk-assessment": "リスクアセスメント",
  machinery: "機械災害",
};

// 掲載ページの全角数字と、PDFからコピーした文書番号の文字間の空白を吸収する。
export function normalizeNoticeSearch(value: string): string {
  return value.normalize("NFKC").toLowerCase().replace(/\s+/g, "");
}

export function matchesNoticeSearch(notice: MhlwNotice, query: string): boolean {
  if (!query.trim()) return true;
  const fields = [
    notice.title, notice.noticeNumber, notice.issuer, notice.docType, notice.category,
    NOTICE_CATEGORY_LABELS[notice.category], notice.lawRef, notice.era, notice.issuedDateRaw, notice.issuedDate,
  ].map((field) => normalizeNoticeSearch(field ?? ""));
  const matches = (term: string) => fields.some((field) => field.includes(term));
  // PDFから貼った文書番号は、別の検索語と一緒でも一続きの番号として照合する。
  const terms = query.normalize("NFKC").toLowerCase().trim()
    .replace(/(?:基\s*発|基\s*安\s*発|健\s*発|職\s*発|基\s*収)\s*(?:\d\s*){4}第\s*(?:\d\s*)+号/g, normalizeNoticeSearch)
    .split(/\s+/);
  return matches(terms.join("")) || terms.every(matches);
}
