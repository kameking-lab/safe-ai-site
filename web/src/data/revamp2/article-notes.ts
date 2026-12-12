export type ArticleNote = {
  points: string[];
  examples: string[];
  related: { lawId: string; artSlug: string; note: string }[];
};

export type ArticleNotes = Record<string, ArticleNote>;

type NoteSource = {
  name: string;
  revision: string;
  checkedOn: string;
  load: () => Promise<{ default: ArticleNotes }>;
};

// 法令ナビでは選択した法令の解説だけを読み込む。条文本文の検証状態とは独立した出典。
export const noteSources: Record<string, NoteSource> = {
  "354M50002000018": {
    name: "粉じん障害防止規則",
    revision: "20261001_508M60000100116",
    checkedOn: "2026-12-12",
    load: () => import("./article-notes/354M50002000018.json"),
  },
  "360AC0000000088": {
    name: "労働者派遣法",
    revision: "20261001_507AC0000000063",
    checkedOn: "2026-12-12",
    load: () => import("./article-notes/360AC0000000088.json"),
  },
  "361M50002000003": {
    name: "女性労働基準規則",
    revision: "20190507_501M60000100001",
    checkedOn: "2026-12-12",
    load: () => import("./article-notes/361M50002000003.json"),
  },
  "403AC0000000076": {
    name: "育児・介護休業法",
    revision: "20261001_507AC0000000063",
    checkedOn: "2026-12-12",
    load: () => import("./article-notes/403AC0000000076.json"),
  },
  "417M60000100021": {
    name: "石綿障害予防規則",
    revision: "20260401_508M60000100003",
    checkedOn: "2026-12-12",
    load: () => import("./article-notes/417M60000100021.json"),
  },
};

export function articleLabel(artSlug: string) {
  const [article, ...branches] = artSlug.split("-");
  return [`第${article}条`, ...branches].join("の");
}

export function articleSourceUrl(lawId: string, artSlug: string) {
  return `https://laws.e-gov.go.jp/law/${lawId}#Mp-At_${artSlug.replaceAll("-", "_")}`;
}

const equalOpportunity = {
  label: "男女雇用機会均等法 第25条",
  url: articleSourceUrl("347AC0000000113", "25"),
};
const safetyOrder = {
  label: "労働安全衛生法施行令 第6条",
  url: articleSourceUrl("347CO0000000318", "6"),
};

export const additionalSources: Record<string, { label: string; url: string }[]> = {
  "360AC0000000088/3": [
    { label: "船員職業安定法 第6条", url: articleSourceUrl("323AC0000000130", "6") },
  ],
  "360AC0000000088/23-2": [
    { label: "労働者派遣法施行規則 第18条の3", url: articleSourceUrl("361M50002000020", "18-3") },
    { label: "厚生労働省の算定式（PDF）", url: "https://www.mhlw.go.jp/content/11600000/000644421.pdf#page=2" },
  ],
  "360AC0000000088/24": [
    { label: "職業安定法 第20条", url: articleSourceUrl("322AC0000000141", "20") },
  ],
  "360AC0000000088/47-9": [equalOpportunity],
  "403AC0000000076/21": [
    {
      label: "厚生労働省の育児・介護休業法改正のポイント",
      url: "https://www.mhlw.go.jp/seisakunitsuite/bunya/koyou_roudou/koyoukintou/ryouritsu/ikuji/law-amendment/",
    },
  ],
  "403AC0000000076/52-6": [equalOpportunity],
  "417M60000100021/2": [safetyOrder],
  "417M60000100021/3": [
    {
      label: "厚生労働省の石綿関係法令・通知",
      url: "https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/koyou_roudou/roudoukijun/sekimen/other/index_00006.html",
    },
  ],
  "417M60000100021/4-2": [
    { label: "厚生労働省の事前調査結果の報告基準", url: "https://www.ishiwata.mhlw.go.jp/procedures/" },
  ],
  "417M60000100021/5": [
    { label: "労働安全衛生法 第88条", url: articleSourceUrl("347AC0000000057", "88") },
  ],
  "417M60000100021/19": [safetyOrder],
};
