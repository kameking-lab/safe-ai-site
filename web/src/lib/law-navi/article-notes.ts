import { articleLabel, articleSourceUrl, additionalSources, noteSources as detailedSources, type ArticleNotes } from "@/data/revamp2/article-notes";
import part5Sources from "@/data/revamp2/article-note-sources-part5.json";
export type { ArticleNote, ArticleNotes } from "@/data/revamp2/article-notes";

// 照合した正文と改正時点は web/docs/revamp2/article-notes-unsure-part*.md に記録。
export const NOTES_CHECKED_ON = "2026-12-12";

export const noteLaws: {
  id: string;
  title: string;
  load: () => Promise<{ default: ArticleNotes }>;
}[] = [
  {
    id: "322AC0000000049",
    title: "労働基準法",
    load: () => import("@/data/revamp2/article-notes/322AC0000000049.json"),
  },
  {
    id: "322AC0000000050",
    title: "労働者災害補償保険法",
    load: () => import("@/data/revamp2/article-notes/322AC0000000050.json"),
  },
  {
    id: "329M50002000013",
    title: "年少者労働基準規則",
    load: () => import("@/data/revamp2/article-notes/329M50002000013.json"),
  },
  {
    id: "335AC0000000030",
    title: "じん肺法",
    load: () => import("@/data/revamp2/article-notes/335AC0000000030.json"),
  },
];

export const articleNumber = articleLabel;

export const allNoteLaws: typeof noteLaws = [
  ...noteLaws,
  ...Object.entries(detailedSources).map(([id, { name, load }]) => ({ id, title: name, load })),
  { id: "335AC0000000139", title: "電気工事士法", load: () => import("@/data/revamp2/article-notes/335AC0000000139.json") },
  { id: "341AC0000000132", title: "労働施策総合推進法", load: () => import("@/data/revamp2/article-notes/341AC0000000132.json") },
  { id: "347AC0000000057", title: "労働安全衛生法", load: () => import("@/data/revamp2/article-notes/347AC0000000057.json") },
  { id: "347AC0000000113", title: "男女雇用機会均等法", load: () => import("@/data/revamp2/article-notes/347AC0000000113.json") },
  { id: "347CO0000000318", title: "労働安全衛生法施行令", load: () => import("@/data/revamp2/article-notes/347CO0000000318.json") },
  { id: "347M50002000032", title: "労働安全衛生規則", load: () => import("@/data/revamp2/article-notes/347M50002000032.json") },
  { id: "347M50002000033", title: "ボイラー及び圧力容器安全規則", load: () => import("@/data/revamp2/article-notes/347M50002000033.json") },
  { id: "347M50002000034", title: "クレーン等安全規則", load: () => import("@/data/revamp2/article-notes/347M50002000034.json") },
  { id: "347M50002000041", title: "電離放射線障害防止規則", load: () => import("@/data/revamp2/article-notes/347M50002000041.json") },
  { id: "347M50002000042", title: "酸素欠乏症等防止規則", load: () => import("@/data/revamp2/article-notes/347M50002000042.json") },
  { id: "347M50002000043", title: "事務所衛生基準規則", load: () => import("@/data/revamp2/article-notes/347M50002000043.json") },
  { id: "350AC0000000028", title: "作業環境測定法", load: () => import("@/data/revamp2/article-notes/350AC0000000028.json") },
];

// 条文ページがない参照先もあるため、関連条文も直接 e-Gov の本則へ案内する。
const titles: Record<string, string> = {
  ...Object.fromEntries(allNoteLaws.map(({ id, title }) => [id, title])),
  "322M40000100023": "労働基準法施行規則",
  "335M50002000006": "じん肺法施行規則",
  "337AC0000000139": "行政事件訴訟法",
  "419AC0000000128": "労働契約法",
  "426AC0000000068": "行政不服審査法",
};

export function articleSource(lawId: string, slug: string) {
  return {
    title: `${titles[lawId]} ${articleNumber(slug)}`,
    url: articleSourceUrl(lawId, slug),
  };
}

const filing = articleSource("347AC0000000057", "88");
const machinery = articleSource("347CO0000000318", "12");
const craneExclusions = articleSource("347M50002000034", "2");

const extraSources: Record<string, ReturnType<typeof articleSource>[]> = {
  "347AC0000000057/66-10": [{
    title: "厚生労働省「ストレスチェック制度」対象人数と施行日（PDF・14ページ）",
    url: "https://www.mhlw.go.jp/content/11202000/001748780.pdf#page=14",
  }],
  "347M50002000033/10": [filing, machinery],
  "347M50002000033/41": [filing, machinery],
  "347M50002000034/5": [filing, machinery],
  "347M50002000034/10": [machinery],
  "347M50002000034/11": [filing, articleSource("347CO0000000318", "13")],
  "347M50002000034/16": [machinery],
  "347M50002000034/21": [craneExclusions],
  "347M50002000034/40": [machinery],
  "347M50002000034/61": [filing, machinery],
  "347M50002000034/63": [machinery],
  "347M50002000034/96": [filing, machinery],
  "347M50002000034/222": [craneExclusions],
  "322AC0000000049/32-5": [articleSource("322M40000100023", "12-5")],
  "322AC0000000049/38-3": [articleSource("322M40000100023", "24-2-2")],
  "322AC0000000049/93": [articleSource("419AC0000000128", "12")],
  "322AC0000000050/39": [articleSource("426AC0000000068", "22")],
  "322AC0000000050/40": [articleSource("337AC0000000139", "8")],
  "329M50002000013/10": [articleSource("322M40000100023", "7")],
  "335AC0000000030/9-2": [articleSource("335M50002000006", "12")],
  "335AC0000000030/17": [articleSource("335M50002000006", "22")],
  "335AC0000000030/20": [articleSource("337AC0000000139", "8")],
  "335AC0000000030/21": [articleSource("335M50002000006", "27")],
};

export function noteSources(lawId: string, slug: string) {
  const key = `${lawId}/${slug}`;
  const source = part5Sources.laws[lawId as keyof typeof part5Sources.laws];
  return [
    articleSource(lawId, slug),
    ...(extraSources[key] ?? []),
    ...(additionalSources[key] ?? []).map(({ label, url }) => ({ title: label, url })),
    ...(source?.additionalSources ?? []).filter(({ artSlugs }) => artSlugs.includes(slug)),
  ];
}
