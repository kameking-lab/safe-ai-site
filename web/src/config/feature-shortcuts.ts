import type { FeaturePortfolioEntry } from "./feature-portfolio";
import { isPublicRouteAvailable } from "@/lib/public-content-policy";

export type FeatureShortcut = Pick<FeaturePortfolioEntry, "label" | "route" | "userValue" | "keywords" | "searchGroup">;

// 全機能の直接リンクと横断検索で、同じ名前・検索語・分類を使う。
const shortcuts: FeatureShortcut[] = [
  {
    label: "朝礼クイックアクセス",
    route: "/quick",
    userValue: "朝礼の前に気象警報や事故事例を確認し、KY用紙を作成できます。",
    keywords: ["朝礼の準備", "朝礼ネタ"],
    searchGroup: "tool",
  },
  {
    label: "安全研修",
    route: "/training/safety-seminars",
    userValue: "社内の安全教育に使うスライドや配布資料をテーマから探せます。",
    keywords: ["安全研修ライブラリ", "社内研修", "PowerPoint", "PDF"],
    searchGroup: "education",
  },
  {
    label: "AI実務研修",
    route: "/training/ai-seminars",
    userValue: "メールや報告書を例に、生成AIへの依頼や回答の確認を演習できます。",
    keywords: ["生成AI研修", "社内研修", "AIチャット"],
    searchGroup: "education",
  },
  {
    label: "建設計算ツール",
    route: "/tools/construction-calculators",
    userValue: "土量やコンクリートの数量を概算したり、勾配や座標を計算したりできます。",
    keywords: ["建設計算", "現場計算", "数量計算"],
    searchGroup: "tool",
  },
  {
    label: "現場安全看板",
    route: "/materials/safety-images",
    userValue: "掲示したい安全看板を選び、表示する言語や文字を変更して印刷用に保存できます。",
    keywords: ["安全看板ライブラリ", "安全画像", "多言語", "PDF"],
    searchGroup: "tool",
  },
];

export const FEATURE_SHORTCUTS = shortcuts.filter(({ route }) => isPublicRouteAvailable(route));
