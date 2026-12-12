// 照合した正文と改正時点は docs/revamp2/article-notes-unsure-part1.md に記録。
export const NOTES_CHECKED_ON = "2026-12-12";

export type ArticleNote = {
  points: string[];
  examples: string[];
  related: { lawId: string; artSlug: string; note: string }[];
};

export type ArticleNotes = Record<string, ArticleNote>;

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

export function articleNumber(slug: string) {
  const [article, ...branches] = slug.split("-");
  return `第${article}条${branches.map((n) => "の" + n).join("")}`;
}

// 条文ページがない参照先もあるため、関連条文も直接 e-Gov の本則へ案内する。
const titles: Record<string, string> = {
  ...Object.fromEntries(noteLaws.map(({ id, title }) => [id, title])),
  "347AC0000000057": "労働安全衛生法",
  "322M40000100023": "労働基準法施行規則",
  "335M50002000006": "じん肺法施行規則",
  "337AC0000000139": "行政事件訴訟法",
  "419AC0000000128": "労働契約法",
  "426AC0000000068": "行政不服審査法",
};

export function articleSource(lawId: string, slug: string) {
  return {
    title: `${titles[lawId]} ${articleNumber(slug)}`,
    url: `https://laws.e-gov.go.jp/law/${lawId}#Mp-At_${slug.replaceAll("-", "_")}`,
  };
}

const extraSources: Record<string, ReturnType<typeof articleSource>[]> = {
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
  return [articleSource(lawId, slug), ...(extraSources[`${lawId}/${slug}`] ?? [])];
}
