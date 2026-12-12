import "server-only";
import {
  articleFatalAccidentMap,
  FATAL_ACCIDENT_LAW_REVISION,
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
    !!pair.quote.trim() &&
    !!text?.includes(pair.quote)
  );
}

// 照合した版・条項・事故型・公開可能な抜粋が揃わない行は表示しない。
export async function getArticleFatalAccidents(focus?: AccidentFocus) {
  const lawId = LAW_METADATA.安衛則.egovLawId;
  const source = findSourceRegistryRecord(FATAL_ACCIDENT_LAW_SOURCE);
  if (!lawId || !source || source.disclosure !== "public") return [];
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
    { egovUrlForEntry, resolveLawNaviEntry },
    { fatalRecordDescription, fatalRecordSource, getVerifiedFatalRecord },
  ] = await Promise.all([
    loadFulltextLaw(lawId),
    import("@/lib/law-navi/fulltext-navi"),
    import("@/lib/law-navi/permalink"),
    import("@/lib/seo/fatal-records"),
  ]);
  if (law?.revisionId !== FATAL_ACCIDENT_LAW_REVISION) return [];

  const rows = await Promise.all(
    pairs.map(async (pair) => {
      const article = law.articles.find((a) => a.articleNum === pair.articleNum);
      if (!article || !matchesProvision(pair, article)) return null;

      const type = getHazardType(pair.hazard);
      const record = getVerifiedFatalRecord(pair.recordId);
      if (
        !record ||
        record.type !== type.mhlwLabel ||
        !pair.recordQuote.trim() ||
        !fatalRecordDescription(record).includes(pair.recordQuote)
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
        egovUrl: egovUrlForEntry(entry),
        lawSource: source,
        recordPath: `/fatal-accidents/${record.id}`,
        recordSource: fatalRecordSource(record),
      };
    }),
  );
  return rows.filter((row) => row !== null);
}
