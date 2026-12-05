/**
 * 就業制限の資格（安衛則 別表第三）と建設機械の区分（安衛令 別表第七）のスナップショット生成 ETL。
 *
 * e-Gov法令API v2 から現行XMLを取得し、表の各行を逐語のまま LawArticle にして
 * `web/src/data/laws/shikaku-beppyo.generated.ts` を再生成する。
 * 法令AIが「バックホウの資格は？」に、別表第三の技能講習名
 * （例：車両系建設機械（整地・運搬・積込み用及び掘削用）運転技能講習）で答えられるようにする。
 *
 * 実行: node scripts/etl/build-shikaku-beppyo-snapshot.mjs   (web/ から)
 * 出力が変わった場合は法改正の可能性 → shikaku-beppyo.test.ts の期待値を見直す。
 */
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../src/data/laws/shikaku-beppyo.generated.ts",
);
const LAWS = {
  kisoku: "347M50002000032", // 労働安全衛生規則
  rei: "347CO0000000318", // 労働安全衛生法施行令
};
const sha256 = (value) => createHash("sha256").update(value).digest("hex");

async function fetchLawXml(lawId) {
  const url = `https://laws.e-gov.go.jp/api/2/law_data/${lawId}?law_full_text_format=xml`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`e-Gov API ${lawId}: HTTP ${res.status}`);
  const json = await res.json();
  const xml = Buffer.from(json.law_full_text, "base64").toString("utf8");
  return {
    xml,
    revisionId: json.revision_info.law_revision_id.replace(`${lawId}_`, ""),
    sha256: sha256(xml),
  };
}

/** タグを剥がし、XMLの改行・インデントだけを落とす（本文の全角空白は残す）。 */
function plain(inner) {
  return inner
    .replace(/<Rt>[^<]*<\/Rt>/g, "")
    // 同じ欄の文（一　…　二　…）の間は全角空白で区切る。
    .replace(/<\/Sentence>\s*<Sentence[^>]*>/g, "　")
    .replace(/<[^>]+>/g, "")
    .replace(/[ \t\r\n]+/g, "");
}

function appendixTable(xml, title) {
  const at = xml.search(new RegExp(`<AppdxTableTitle[^>]*>${title}`));
  if (at < 0) throw new Error(`${title} が見つかりません`);
  const start = xml.lastIndexOf("<AppdxTable>", at);
  return xml.slice(start, xml.indexOf("</AppdxTable>", start));
}

function canonical(article) {
  return sha256(JSON.stringify([article.law, article.articleNum, article.text]));
}

/** 業務の区分（上欄）から、検索と選択に使う語。本文ではない。 */
const ROW_KEYWORDS = [
  [/令第二十条第一号/, ["発破"]],
  [/令第二十条第二号/, ["揚貨装置"]],
  [/令第二十条第[三四五]号/, ["ボイラー"]],
  [/令第二十条第六号/, ["クレーン", "天井クレーン", "床上操作式クレーン"]],
  [/令第二十条第七号/, ["移動式クレーン", "ラフタークレーン", "トラッククレーン", "ユニック"]],
  [/令第二十条第八号/, ["デリック"]],
  [/令第二十条第九号/, ["潜水"]],
  [/令第二十条第十号/, ["ガス溶接", "溶断", "ガス切断"]],
  [/令第二十条第十一号/, ["フォークリフト"]],
  [/令別表第七第一号又は第二号/, ["車両系建設機械", "バックホウ", "バックホー", "ドラグショベル", "パワーショベル", "ユンボ", "ブルドーザー", "掘削用", "整地"]],
  [/令別表第七第三号/, ["車両系建設機械", "基礎工事用", "くい打機", "杭打機", "アースドリル"]],
  [/令別表第七第六号/, ["車両系建設機械", "解体用", "ブレーカ", "解体機"]],
  [/令第二十条第十三号/, ["ショベルローダー", "フォークローダー"]],
  [/令第二十条第十四号/, ["不整地運搬車", "キャリアダンプ"]],
  [/令第二十条第十五号/, ["高所作業車"]],
  [/令第二十条第十六号/, ["玉掛け"]],
];

function beppyo3Rows(law) {
  const table = appendixTable(law.xml, "別表第三");
  const rows = [...table.matchAll(/<TableRow>([\s\S]*?)<\/TableRow>/g)].map((row) =>
    [...row[1].matchAll(/<TableColumn[^>]*>([\s\S]*?)<\/TableColumn>/g)].map((col) => plain(col[1])),
  );
  const [header, ...body] = rows;
  if (header.join("|") !== "業務の区分|業務につくことができる者")
    throw new Error("別表第三の見出しが変わりました");
  return body.map(([upper, lower]) => {
    const article = {
      law: "労働安全衛生規則",
      lawShort: "安衛則",
      articleNum: `別表第三（${upper}）`,
      articleTitle: "就業制限についての資格（第四十一条関係）",
      text: `業務の区分：${upper}　業務につくことができる者：${lower}`,
      keywords: [
        "就業制限",
        "資格",
        "技能講習",
        "免許",
        "別表第三",
        ...ROW_KEYWORDS.filter(([re]) => re.test(upper)).flatMap(([, words]) => words),
      ],
    };
    return article;
  });
}

function beppyo7(law) {
  const table = appendixTable(law.xml, "別表第七");
  const text = table
    .replace(/<Rt>[^<]*<\/Rt>/g, "")
    .replace(/<AppdxTableTitle[^>]*>[\s\S]*?<\/AppdxTableTitle>/, "")
    .replace(/<RelatedArticleNum>[\s\S]*?<\/RelatedArticleNum>/, "")
    .replace(/<\/Sentence>\s*<\/Column>\s*<Column[^>]*>\s*<Sentence[^>]*>/g, "　")
    .replace(/<(?:ItemTitle|Subitem1Title)>/g, "　")
    .replace(/<\/(?:ItemTitle|Subitem1Title)>/g, "　")
    .replace(/<[^>]+>/g, "")
    .replace(/[ \t\r\n]+/g, "")
    .replace(/^　+/, "");
  return {
    law: "労働安全衛生法施行令",
    lawShort: "安衛令",
    articleNum: "別表第七",
    articleTitle: "建設機械（第十条、第十三条、第二十条関係）",
    text,
    keywords: ["建設機械", "車両系建設機械", "バックホウ", "ドラグショベル", "ブルドーザー", "解体用", "基礎工事用", "別表第七"],
  };
}

const [kisoku, rei] = await Promise.all([fetchLawXml(LAWS.kisoku), fetchLawXml(LAWS.rei)]);
const fetchedAt = new Date().toISOString();
const stamp = (article, lawId, law) => ({
  ...article,
  sourceKind: "egov-fulltext-snapshot",
  sourceUrl: `https://laws.e-gov.go.jp/law/${lawId}`,
  sourceLawId: lawId,
  sourceRevisionId: law.revisionId,
  sourceFetchedAt: fetchedAt,
  sourceHash: law.sha256,
  contentHash: canonical(article),
  verificationStatus: "snapshot-hash-verified",
  humanReviewStatus: "not-reviewed",
});
const articles = [
  ...beppyo3Rows(kisoku).map((a) => stamp(a, LAWS.kisoku, kisoku)),
  stamp(beppyo7(rei), LAWS.rei, rei),
];

const body = `// 自動生成: node scripts/etl/build-shikaku-beppyo-snapshot.mjs（手で直さない）
// 出典: e-Gov法令API v2（安衛則 ${kisoku.revisionId}、安衛令 ${rei.revisionId}）
import type { LawArticle } from "./law-types";

/** 安衛則 別表第三（就業制限についての資格）の各行と、安衛令 別表第七（建設機械）。逐語。 */
export const shikakuBeppyoArticles: readonly LawArticle[] = ${JSON.stringify(articles, null, 2)};
`;
writeFileSync(OUT, body);
console.log(`wrote ${articles.length} articles → ${OUT}`);
