import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LAW_NAVI_ENTRIES, resolveLawNaviEntry } from "@/lib/law-navi/permalink";
import { ArticleNotesSection } from "./article-notes-section";

describe("条文の要点と現場例", () => {
  it("既存の対象ページに要点・確認例・関連条文と出典を表示する", () => {
    const entries = LAW_NAVI_ENTRIES.filter((entry) =>
      /^347M5000200003[5679]$/.test(entry.egovLawId),
    );
    expect(entries.length).toBeGreaterThan(0);
    for (const entry of entries) {
      const html = renderToStaticMarkup(<ArticleNotesSection entry={entry} />);
      expect(html, entry.path).toContain(`${entry.article.articleNum}の要点`);
      expect(html).toContain("現場での確認例");
      expect(html).toContain('href="/law-navi/');
      expect(html).toContain(`https://laws.e-gov.go.jp/law/${entry.egovLawId}`);
      expect(html).toContain("2026-12-12");
    }
  });

  it("同じURLに短縮される別の枝番や対象外の法令に解説を表示しない", () => {
    const entry = resolveLawNaviEntry("347M50002000036", "30-2")!;
    const html = renderToStaticMarkup(<ArticleNotesSection entry={entry} />);
    expect(html).toContain("異常の所見");
    expect(html).toContain("労働安全衛生法第66条の4");
    const other = { ...entry, article: { ...entry.article, articleNum: "第30条の2の2" } };
    expect(ArticleNotesSection({ entry: other })).toBeNull();
    expect(ArticleNotesSection({ entry: { ...entry, egovLawId: "347AC0000000057" } })).toBeNull();
  });
});
