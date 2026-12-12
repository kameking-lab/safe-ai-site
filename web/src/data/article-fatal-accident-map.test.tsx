import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ArticleComparison, ArticleComparisonLink } from "@/components/fatal-accidents/article-comparison";
import { getArticleFatalAccidents, matchesProvision } from "@/lib/accidents/article-fatal-accidents";
import { getHazardType } from "@/lib/accidents/type-normalization";
import * as loader from "@/lib/laws-fulltext/loader";
import { resolveFulltextArticle } from "@/lib/laws-fulltext/loader";
import { fatalRecordDescription, fatalRecordSource, getVerifiedFatalRecord } from "@/lib/seo/fatal-records";
import {
  articleFatalAccidentMap as pairs,
  articleFatalAccidentStats,
  FATAL_ACCIDENT_LAW_SOURCE,
  CASE_SOURCES_CHECKED_ON,
} from "./article-fatal-accident-map";
import { findSourceRegistryRecord } from "./source-registry";

const lawId = "347M50002000032";

describe("事故の型と安衛則・死亡災害個票", () => {
  afterEach(() => { vi.restoreAllMocks(); });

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

  it.each(pairs)("$articleNum・$recordId の指定項・号の引用と関連個票の要約を照合する", async (pair) => {
    const article = await resolveFulltextArticle(lawId, pair.articleNum);
    expect(article).toBeTruthy();
    expect(matchesProvision(pair, article!)).toBe(true);
    expect(article!.text).toContain(pair.quote);
    const paragraph = article!.paragraphs.find((p) => p.num === pair.paragraph);
    const part = pair.item ? paragraph?.items?.find((i) => i.num === pair.item) : paragraph;
    expect(part?.text).toContain(pair.quote);
    const record = getVerifiedFatalRecord(pair.recordId);
    expect(record?.type).toBe(getHazardType(pair.hazard).mhlwLabel);
    expect(record!.description).toContain(pair.recordKeyword);
    expect(fatalRecordDescription(record!)).toBe(pair.summary);
    if (pair.sourceLocation) {
      const source = fatalRecordSource(record!);
      expect(pair.sourceUrl).toBe(source.archiveUrl);
      expect(pair.sourceLocation).toContain(`ID ${source.officialId}・${source.row}行目`);
    } else {
      expect(pair.sourceUrl).toMatch(/^https:\/\/.+\.pdf#page=\d+$/);
    }
    expect(pair.comparisonNote.trim()).not.toBe("");
  });

  it("条全体に文字列があっても号違い、引用改変、削除条なら不採用", async () => {
    const pair = pairs.find((p) => p.hazard === "traffic-road")!;
    const article = (await resolveFulltextArticle(lawId, pair.articleNum))!;
    expect(matchesProvision({ ...pair, item: "一" }, article)).toBe(false);
    expect(matchesProvision({ ...pair, quote: pair.quote + "。" }, article)).toBe(false);
    expect(matchesProvision(pair, { ...article, isDeleted: true })).toBe(false);
  });

  it("全行に条アンカー・事例の出典と確認日を示し、未確認の全国原表の情報は載せない", async () => {
    const rows = await getArticleFatalAccidents();
    expect(rows.map((row) => row.recordId)).toEqual(pairs.map((pair) => pair.recordId));
    const html = renderToStaticMarkup(await ArticleComparison({}));
    const source = findSourceRegistryRecord(FATAL_ACCIDENT_LAW_SOURCE)!;
    expect(source.url).toBe(`https://laws.e-gov.go.jp/api/2/law_data/${lawId}`);
    expect(html).toContain(source.retrievedAt);
    for (const row of rows) {
      expect(row.lawSource).toEqual(source);
      const anchor = row.articleNum.match(/\d+/g)!.join("_");
      expect(row.egovUrl).toBe(`https://laws.e-gov.go.jp/law/${lawId}#Mp-At_${anchor}`);
      expect(html).toContain(`href="${row.egovUrl}"`);
      expect(html).toContain(`href="${row.lawPath}"`);
      expect(html).toContain(`href="/fatal-accidents/${row.recordId}"`);
      expect(html).toContain(row.publisher);
      expect(html).toContain(`href="${row.sourceUrl}"`);
      if (row.sourceLocation) expect(html).toContain(row.sourceLocation);
      expect(html).toContain(CASE_SOURCES_CHECKED_ON);
      expect(html).toContain(row.location);
      expect(html).toContain(row.quote);
      expect(html).toContain(row.summary);
    }
    expect(html).toContain("原動機を止め、かつ、");
    expect(html).not.toContain("000760842.pdf");
    expect(html).toContain("危険な箇所に覆いを設ける等の措置");
    expect(html).toContain("つき固め作業をしていた作業員");
    expect(html).toContain("作業責任者は、列車の接近時にバラストを補充");
    expect(html).not.toMatch(/原表照合|シート1|（ID |片吊り|頭部を直撃|２００ｃｃ|深さ約５メートル|缶内に充満/);
  });

  it("版の更新では同文の条を残し、引用外が変わった条だけを保留する", async () => {
    const law = (await loader.loadFulltextLaw(lawId))!;
    const next = { ...law, revisionId: "test-revision" };
    const load = vi.spyOn(loader, "loadFulltextLaw").mockResolvedValue(next);
    expect(await getArticleFatalAccidents()).toHaveLength(pairs.length);
    const changed = "第519条";
    load.mockResolvedValue({
      ...next,
      articles: law.articles.map((a) => a.articleNum === changed ? { ...a, text: a.text + "差分" } : a),
    });
    expect((await getArticleFatalAccidents()).map((r) => r.recordId)).toEqual(
      pairs.filter((p) => p.articleNum !== changed).map((p) => p.recordId),
    );
  });

  it("掲載できる条がなければ比較欄も各ページの案内リンクも出さない", async () => {
    const links = ["#accident-provisions", "/fatal-accidents#accident-provisions", "/law-navi#accident-provisions"] as const;
    const props = { children: "読み比べる", className: "underline" };
    for (const href of links) {
      expect(renderToStaticMarkup(await ArticleComparisonLink({ href, ...props }))).toContain(`href="${href}"`);
    }
    vi.spyOn(loader, "loadFulltextLaw").mockResolvedValue(null);
    expect(await ArticleComparison({})).toBeNull();
    for (const href of links) {
      expect(await ArticleComparisonLink({ href, ...props })).toBeNull();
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
