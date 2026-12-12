import { readFileSync } from "node:fs";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { articleSource, noteLaws } from "@/lib/law-navi/article-notes";
import type { FulltextLaw } from "@/lib/laws-fulltext/types";
import { ArticleNotePicker } from "./article-note-picker";

afterEach(cleanup);

describe("条文の解説", () => {
  it("条番号だけを確認した条は選択肢にも本文にも未確認の説明を載せない", async () => {
    render(<ArticleNotePicker />);
    const law = noteLaws[0];
    const draft = (await law.load()).default["1"];
    fireEvent.change(screen.getByLabelText("解説を読む法令"), { target: { value: law.id } });
    const option = await screen.findByRole("option", { name: /^第1条\s/ });
    expect(option.textContent).not.toContain(draft.points[0].slice(0, 12));
    fireEvent.change(screen.getByLabelText("解説を読む条文"), { target: { value: "1" } });
    const section = screen.getByRole("region", { name: "労働基準法 第1条の原文と関連条文" });
    expect(section.textContent).toContain("条番号の確認日");
    expect(section.querySelector("a")?.href).toBe(articleSource(law.id, "1").url);
    for (const text of [...draft.points, ...draft.examples, ...draft.related.map((ref) => ref.note)]) {
      expect(section.textContent).not.toContain(text);
    }
  });

  it.each(noteLaws)("$title の削除条以外に解説があり、関連条文が実在する", async (law) => {
    const { default: notes } = await law.load();
    const articleSlugs = (id: string) => {
      const data: FulltextLaw = JSON.parse(readFileSync(`src/data/laws-fulltext/${id}.json`, "utf8"));
      return new Set(data.articles.filter((a) => !a.isDeleted).map((a) => a.sortKey.join("-")));
    };
    expect(new Set(Object.keys(notes))).toEqual(articleSlugs(law.id));
    const targets = new Map<string, Set<string>>();
    for (const note of Object.values(notes)) {
      expect(note.points.length).toBeGreaterThan(0);
      expect(note.examples.length).toBeGreaterThan(0);
      expect(note.related.length).toBeGreaterThan(0);
      for (const { lawId, artSlug } of note.related) {
        if (!targets.has(lawId)) targets.set(lawId, articleSlugs(lawId));
        expect(targets.get(lawId)?.has(artSlug)).toBe(true);
        expect(articleSource(lawId, artSlug).title).not.toContain("undefined");
      }
    }
  });

  it("枝番を条順で選べ、解説と出典が法令の切替時に入れ替わる", async () => {
    render(<ArticleNotePicker />);
    const law = screen.getByLabelText("解説を読む法令");
    fireEvent.change(law, { target: { value: "322AC0000000049" } });
    await screen.findByRole("option", { name: /^第38条の3\s/ });
    const articles = screen.getByLabelText("解説を読む条文");
    const ids = Array.from(articles.querySelectorAll("option"), (o) => o.value);
    expect(ids.slice(ids.indexOf("32-3"), ids.indexOf("33"))).toEqual([
      "32-3", "32-3-2", "32-4", "32-4-2", "32-5",
    ]);
    fireEvent.change(articles, { target: { value: "38-3" } });
    expect(screen.getByText(/適用には本人の同意/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "労働基準法施行規則 第24条の2の2" }).getAttribute("href"))
      .toBe("https://laws.e-gov.go.jp/law/322M40000100023#Mp-At_24_2_2");
    expect(screen.getByText("2026-12-12")).toBeTruthy();

    fireEvent.change(law, { target: { value: "335AC0000000030" } });
    expect(screen.queryByText(/適用には本人の同意/)).toBeNull();
    await screen.findByRole("option", { name: /^第21条\s/ });
    fireEvent.change(articles, { target: { value: "21" } });
    expect(screen.getByText(/決まった時点で/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "じん肺法施行規則 第27条" })).toBeTruthy();
  });
});
