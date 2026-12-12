import { readFileSync } from "node:fs";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { articleLabel, noteSources } from "@/data/revamp2/article-notes";
import type { FulltextLaw } from "@/lib/laws-fulltext/types";
import { ArticleNotePicker } from "./article-note-picker";

describe("法令ナビの条文解説", () => {
  it("出典の版と条番号が一致し、削除条を除く各条に解説と実在する関連条文がある", async () => {
    const targets = new Set<string>();
    for (const id of [...Object.keys(noteSources), "322AC0000000049"]) {
      const law: FulltextLaw = JSON.parse(readFileSync(`src/data/laws-fulltext/${id}.json`, "utf8"));
      const articles = law.articles.filter((article) => !article.isDeleted);
      const slugs = articles.map((article) => article.sortKey.join("-"));
      for (const slug of slugs) targets.add(`${id}/${slug}`);
      const source = noteSources[id];
      if (!source) continue;
      expect(source.revision).toBe(law.revisionId);
      const notes = (await source.load()).default;
      expect(Object.keys(notes).sort()).toEqual(slugs.sort());
      for (const article of articles) {
        expect(articleLabel(article.sortKey.join("-"))).toBe(article.articleNum);
      }
    }
    for (const source of Object.values(noteSources)) {
      for (const note of Object.values((await source.load()).default)) {
        expect(note.points.length).toBeGreaterThan(0);
        expect(note.examples.length).toBeGreaterThan(0);
        expect(note.related.length).toBeGreaterThan(0);
        for (const ref of note.related) {
          expect(targets.has(`${ref.lawId}/${ref.artSlug}`)).toBe(true);
        }
      }
    }
  });

  it("枝番のある条の出典・算定条件と確認日を表示し、法令を替えると旧表示を消す", async () => {
    render(<ArticleNotePicker />);
    const law = screen.getByLabelText("解説を読む法令");
    const article = screen.getByLabelText("解説を読む条文");
    fireEvent.change(law, { target: { value: "360AC0000000088" } });
    await screen.findByRole("option", { name: /^第23条の2\s/ });
    fireEvent.change(article, { target: { value: "23-2" } });
    const section = screen.getByRole("region", { name: "労働者派遣法 第23条の2の解説" });
    expect(section.textContent).toContain("分子からのみ除きます");
    expect(section.textContent).toContain("分母にはその時間も含めます");
    expect(section.querySelector("time")?.dateTime).toBe("2026-12-12");
    expect(screen.getByText("労働者派遣法施行規則 第18条の3").getAttribute("href"))
      .toBe("https://laws.e-gov.go.jp/law/361M50002000020#Mp-At_18_3");
    fireEvent.change(law, { target: { value: "403AC0000000076" } });
    expect(section.isConnected).toBe(false);
    await screen.findByRole("option", { name: /^第24条\s/ });
    fireEvent.change(article, { target: { value: "24" } });
    expect(screen.getByRole("region", { name: "育児・介護休業法 第24条の解説" }).textContent)
      .toContain("出産前に準備");
  });
});
