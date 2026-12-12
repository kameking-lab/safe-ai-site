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
