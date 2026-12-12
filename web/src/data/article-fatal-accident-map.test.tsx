import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ArticleComparison } from "@/components/fatal-accidents/article-comparison";
import { getArticleFatalAccidents, matchesProvision } from "@/lib/accidents/article-fatal-accidents";
import { getHazardType } from "@/lib/accidents/type-normalization";
import { resolveFulltextArticle } from "@/lib/laws-fulltext/loader";
import { fatalRecordDescription, getVerifiedFatalRecord } from "@/lib/seo/fatal-records";
import {
  articleFatalAccidentMap as pairs,
  articleFatalAccidentStats,
  FATAL_ACCIDENT_LAW_SOURCE,
} from "./article-fatal-accident-map";
import { findSourceRegistryRecord } from "./source-registry";

const lawId = "347M50002000032";

describe("事故の型と安衛則・死亡災害個票", () => {
  it("主要な事故の型を含み、型・条・事例の実数を重複なく集計する", () => {
    const types = pairs.map((pair) => pair.hazard);
    expect(types).toEqual(
      expect.arrayContaining([
        "fall",
        "caught-in",
        "struck-by",
        "flying-falling-object",
        "collapse",
        "electric-shock",
        "traffic-road",
        "harmful-substance",
        "hot-cold-contact",
        "cut-abrasion",
      ]),
    );
    const stats = articleFatalAccidentStats(pairs);
    expect(stats.types).toBe(Map.groupBy(pairs, (pair) => pair.hazard).size);
    expect(stats.articles).toBe(Map.groupBy(pairs, (pair) => pair.articleNum).size);
    expect(stats.records).toBe(pairs.length);
    expect(articleFatalAccidentStats([...pairs, ...pairs])).toEqual(stats);
  });

  it.each(pairs)("$articleNum・$recordId の指定項・号と公開個票に引用が逐字一致する", async (pair) => {
    const article = await resolveFulltextArticle(lawId, pair.articleNum);
    expect(article).toBeTruthy();
    expect(matchesProvision(pair, article!)).toBe(true);
    expect(article!.text).toContain(pair.quote);
    const paragraph = article!.paragraphs.find((p) => p.num === pair.paragraph);
    const part = pair.item ? paragraph?.items?.find((i) => i.num === pair.item) : paragraph;
    expect(part?.text).toContain(pair.quote);
    const record = getVerifiedFatalRecord(pair.recordId);
    expect(record?.type).toBe(getHazardType(pair.hazard).mhlwLabel);
    expect(fatalRecordDescription(record!)).toContain(pair.recordQuote);
  });

  it("条全体に文字列があっても号違い、引用改変、削除条なら不採用", async () => {
    const pair = pairs.find((p) => p.hazard === "traffic-road")!;
    const article = (await resolveFulltextArticle(lawId, pair.articleNum))!;
    expect(matchesProvision({ ...pair, item: "一" }, article)).toBe(false);
    expect(matchesProvision({ ...pair, quote: pair.quote + "。" }, article)).toBe(false);
    expect(matchesProvision(pair, { ...article, isDeleted: true })).toBe(false);
  });

  it("全行の法令ナビと原表を解決し、出典URL・確認日・行番号を表示する", async () => {
    const rows = await getArticleFatalAccidents();
    expect(rows.map((row) => row.recordId)).toEqual(pairs.map((pair) => pair.recordId));
    const html = renderToStaticMarkup(await ArticleComparison({}));
    const source = findSourceRegistryRecord(FATAL_ACCIDENT_LAW_SOURCE)!;
    expect(source.url).toBe(`https://laws.e-gov.go.jp/api/2/law_data/${lawId}`);
    expect(html).toContain(source.retrievedAt);
    for (const row of rows) {
      expect(row.lawSource).toEqual(source);
      expect(row.recordSource.row).toBeGreaterThan(2);
      expect(row.recordSource.url).toMatch(/^https:\/\/anzeninfo\.mhlw\.go\.jp\/.+\.xlsx$/);
      expect(html).toContain(`href="${row.lawPath}"`);
      expect(html).toContain(`href="/fatal-accidents/${row.recordId}"`);
      expect(html).toContain(row.recordSource.url);
      expect(html).toContain(row.recordSource.verifiedOn);
      expect(html).toContain(`${row.recordSource.row}行目`);
      expect(html).toContain(row.location);
      expect(html).toContain(row.quote);
      expect(html).toContain(row.recordQuote);
    }
  });

  it("枝番・号で事例を引き分け、別法令や対応のない事例には表示しない", async () => {
    const focus = { by: "article", articleNum: "第151条の11", lawId } as const;
    const html = renderToStaticMarkup(await ArticleComparison({ focus }));
    expect(html).toContain("第151条の11第1項第一号");
    expect(html).toContain("第151条の11第1項第二号");
    expect(html).not.toContain("第151条の7");
    const recordId = pairs.find((pair) => pair.hazard === "traffic-road")!.recordId;
    const detail = renderToStaticMarkup(await ArticleComparison({ focus: { by: "record", recordId } }));
    expect(detail).toContain(`href="/law-navi/${lawId}/151-11"`);
    expect(detail).not.toContain("第151条の11第1項第一号");
    expect(await ArticleComparison({ focus: { ...focus, lawId: "347AC0000000057" } })).toBeNull();
    expect(await ArticleComparison({ focus: { by: "record", recordId: "unknown" } })).toBeNull();
  });
});
