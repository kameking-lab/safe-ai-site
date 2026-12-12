// @vitest-environment node
import { expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { articleFatalAccidentMap } from "@/data/article-fatal-accident-map";
import { LAW_NAVI_TOPICS } from "@/data/law-navi/topics";
import { verifiedMhlwNotices } from "@/data/public-mhlw-notices";
import { getAllFulltextNaviEntries } from "@/lib/law-navi/fulltext-navi";
import { INDEXABLE_LAW_NAVI_ENTRIES, isIndexableLawNaviEntry } from "@/lib/law-navi/seo-gate";
import { CONCENTRATION_LIMITS } from "@/lib/mhlw-chemicals";
import { getVerifiedFatalRecord } from "@/lib/seo/fatal-records";
import { isIndexableChemical } from "@/lib/seo/index-quality";

// Proxy と SPA には本文や巨大なサーバー専用データを含めず、実在する URL の索引だけを渡す。
// 掲載範囲の変更時は差分を確認し、vitest run src/lib/ad-pages.test.ts -u で更新する。
// https://support.google.com/publisherpolicies/answer/11112688?hl=ja （2026-12-12 確認）
it("公開・index 対象のうち、解説・教材・データ・計算機の正規パスだけを広告対象にする", async () => {
  const pages = new Set(sitemap().map(({ url }) => new URL(url).pathname));
  const paths = [
    "/", "/guides", "/laws", "/laws/glossary", "/law-hierarchy", "/law-navi",
    "/law-navi/beppyo", "/circulars", "/glossary", "/chemical-database",
    "/accidents-analytics", "/fatal-accidents", "/fatal-accidents/by-industry",
    "/fatal-accidents/by-type", "/morning-briefing", "/ky-examples",
    "/resources", "/resources/mlit", "/resources/netis-safety",
    "/training/visual-ky", "/training/safety-seminars", "/training/ai-seminars",
    "/tools/construction-calculators", "/materials/safety-images",
  ];
  for (const path of paths) expect(pages.has(path), path).toBe(true);
  for (const path of pages) {
    if (/^\/(?:guides|training\/(?:visual-ky|safety-seminars|ai-seminars)|tools\/construction-calculators|construction-calc|materials\/safety-images)\/[a-z0-9-]+$/.test(path)) {
      paths.push(path);
    }
  }
  for (const { id } of verifiedMhlwNotices) paths.push(`/circulars/${id}`);
  for (const { id } of LAW_NAVI_TOPICS) paths.push(`/law-navi/topics/${id}`);
  // 死亡災害は原典照合済みで条文との比較解説がある個票に絞る。
  for (const { recordId } of articleFatalAccidentMap) {
    expect(getVerifiedFatalRecord(recordId)).toBeDefined();
    paths.push(`/fatal-accidents/${recordId}`);
  }
  const laws: Record<string, string[]> = {};
  const fulltext = (await getAllFulltextNaviEntries()).filter(isIndexableLawNaviEntry);
  for (const entry of [...INDEXABLE_LAW_NAVI_ENTRIES, ...fulltext]) {
    (laws[entry.egovLawId] ??= []).push(entry.artSlug);
  }
  const chemicals = Object.entries(CONCENTRATION_LIMITS.substances)
    .filter(([cas, entry]) => isIndexableChemical(cas, entry))
    .map(([cas]) => cas).sort();
  const index = { paths: paths.sort(), laws, chemicals };
  await expect(JSON.stringify(index, null, 2) + "\n").toMatchFileSnapshot("../data/ad-pages.json");
});
