import "server-only";
import { cache } from "react";
import { createHash } from "node:crypto";
import {
  articleFatalAccidentMap,
  PROVISION_HASHES,
  FATAL_ACCIDENT_LAW_SOURCE,
  type ArticleFatalAccident,
} from "@/data/article-fatal-accident-map";
import { LAW_METADATA } from "@/data/law-metadata";
import { findSourceRegistryRecord } from "@/data/source-registry";
import { getHazardType } from "@/lib/accidents/type-normalization";
import { loadFulltextLaw } from "@/lib/laws-fulltext/loader";
import type { FulltextArticle } from "@/lib/laws-fulltext/types";

export type AccidentFocus =
  | { by: "article"; lawId: string; articleNum: string }
  | { by: "record"; recordId: string };

export function matchesProvision(pair: ArticleFatalAccident, article: FulltextArticle) {
  const paragraph = article.paragraphs.find((p) => p.num === pair.paragraph);
  const text = pair.item ? paragraph?.items?.find((i) => i.num === pair.item)?.text : paragraph?.text;
  return (
    !article.isDeleted &&
    article.articleNum === pair.articleNum &&
    createHash("sha256").update(article.text).digest("hex") === PROVISION_HASHES[pair.articleNum] &&
    !!pair.quote.trim() &&
    !!text?.includes(pair.quote)
  );
}

// 照合した条文・条項・事故型・事例の出典が揃わない行は表示しない。
export const getArticleFatalAccidents = cache(async (focus?: AccidentFocus) => {
  const lawId = LAW_METADATA.安衛則.egovLawId;
  const source = findSourceRegistryRecord(FATAL_ACCIDENT_LAW_SOURCE);
  if (
    !lawId ||
    source?.disclosure !== "public" ||
    !source.hash ||
    source.url !== `https://laws.e-gov.go.jp/api/2/law_data/${lawId}`
  ) return [];
  const pairs = articleFatalAccidentMap.filter((pair) => {
    if (!focus) return true;
    if (focus.by === "record") return focus.recordId === pair.recordId;
    return focus.lawId === lawId && focus.articleNum === pair.articleNum;
  });
  if (!pairs.length) return [];
  // 対応のない詳細ページでは反対側のデータベースを読み込まない。
  const [
    law,
    { fulltextArtSlug, resolveFulltextNaviEntry },
    { resolveLawNaviEntry },
    { getVerifiedFatalRecord },
  ] = await Promise.all([
    loadFulltextLaw(lawId),
    import("@/lib/law-navi/fulltext-navi"),
    import("@/lib/law-navi/permalink"),
    import("@/lib/seo/fatal-records"),
  ]);
  if (law?.lawId !== lawId || law.lawTitle !== source.officialName) return [];

  const rows = await Promise.all(
    pairs.map(async (pair) => {
      const article = law.articles.find((a) => a.articleNum === pair.articleNum);
      if (!article || !matchesProvision(pair, article)) return null;

      const type = getHazardType(pair.hazard);
      const record = getVerifiedFatalRecord(pair.recordId);
      if (
        !record ||
        record.type !== type.mhlwLabel ||
        !pair.summary.trim() ||
        !pair.sourceUrl.startsWith("https://") ||
        !pair.recordKeyword.trim() ||
        !record.description.includes(pair.recordKeyword)
      )
        return null;

      const slug = fulltextArtSlug(article.sortKey);
      const entry = resolveLawNaviEntry(lawId, slug) ?? (await resolveFulltextNaviEntry(lawId, slug));
      if (entry?.article.articleNum !== pair.articleNum) return null;

      return {
        ...pair,
        type,
        location: `${pair.articleNum}第${pair.paragraph}項${pair.item ? `第${pair.item}号` : ""}`,
        lawPath: entry.path,
        // e-Gov の条アンカーは枝番号も含む（例 第151条の11 → At_151_11）。
        egovUrl: `https://laws.e-gov.go.jp/law/${lawId}#Mp-At_${article.sortKey.join("_")}`,
        lawSource: source,
        recordPath: `/fatal-accidents/${record.id}`,
        year: record.year,
      };
    }),
  );
  return rows.filter((row) => row !== null);
});
