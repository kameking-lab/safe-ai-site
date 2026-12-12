import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import part3 from "@/data/revamp2/article-notes-sources-part3.json";
import part5 from "@/data/revamp2/article-note-sources-part5.json";
import type { FulltextLaw } from "@/lib/laws-fulltext/types";
import { allNoteLaws, articleNumber, articleSource, NOTES_CHECKED_ON, noteSources } from "./article-notes";

function corpus(id: string): FulltextLaw {
  return JSON.parse(readFileSync(`src/data/laws-fulltext/${id}.json`, "utf8"));
}

describe("法令ナビの解説の統合", () => {
  it("法令の選択肢に重複がなく、各分割の出典の版と確認日が一致する", () => {
    const ids = new Set(allNoteLaws.map(({ id }) => id));
    expect(ids.size).toBe(allNoteLaws.length);
    for (const [id, source] of Object.entries({ ...part3, ...part5.laws })) {
      expect(ids.has(id)).toBe(true);
      expect(source.revisionId).toBe(corpus(id).revisionId);
      expect("checkedAt" in source ? source.checkedAt : part5.checkedAt).toBe(NOTES_CHECKED_ON);
    }
    for (const [id, { additionalSources }] of Object.entries(part5.laws)) {
      for (const { artSlugs, url } of additionalSources) {
        for (const slug of artSlugs) {
          expect(noteSources(id, slug).map((s) => s.url)).toContain(url);
        }
      }
    }
  });

  it("本条だけでは分からない施行日・適用除外・届出期限にも出典を表示する", () => {
    expect(noteSources("347AC0000000057", "66-10").map(s => s.url))
      .toContain("https://www.mhlw.go.jp/content/11202000/001748780.pdf#page=14");
    for (const slug of ["21", "222"]) {
      expect(noteSources("347M50002000034", slug)).toContainEqual(articleSource("347M50002000034", "2"));
    }
    for (const slug of ["10", "41"]) {
      expect(noteSources("347M50002000033", slug)).toContainEqual(articleSource("347AC0000000057", "88"));
    }
  });

  it.each(allNoteLaws)("$title の各解説と参照先を削除条以外の条番号に照合する", async ({ id, load }) => {
    const notes = (await load()).default;
    const texts = new Map<string, Set<string>>();
    function hasArticle(lawId: string, slug: string) {
      if (!texts.has(lawId)) {
        texts.set(lawId, new Set(corpus(lawId).articles.filter(a => !a.isDeleted).map(a => a.articleNum)));
      }
      return texts.get(lawId)?.has(articleNumber(slug));
    }
    expect(Object.keys(notes).length).toBeGreaterThan(0);
    for (const [slug, note] of Object.entries(notes)) {
      expect(hasArticle(id, slug), slug).toBe(true);
      expect(note.points[0]?.trim()).toBeTruthy();
      expect(note.examples[0]?.trim()).toBeTruthy();
      for (const ref of note.related) {
        expect(hasArticle(ref.lawId, ref.artSlug), `${slug} → ${ref.lawId}/${ref.artSlug}`).toBe(true);
        expect(articleSource(ref.lawId, ref.artSlug).title).not.toContain("undefined");
      }
    }
  });
});
