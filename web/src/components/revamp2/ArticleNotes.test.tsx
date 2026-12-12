import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { getArticleNotes } from "@/lib/revamp2/articleNotes";
import { ArticleNotes } from "./ArticleNotes";

function loadSample(slug: string) {
  const cwd = vi.spyOn(process, "cwd").mockReturnValue(`${import.meta.dirname}/__fixtures__`);
  try {
    return getArticleNotes("SAMPLE", slug);
  } finally {
    cwd.mockRestore();
  }
}

it("注記と解説を表示し、個別収録・全文収録の実在するページだけにリンクする", async () => {
  const notes = await loadSample("1");
  if (!notes) throw new Error("見本の解説がありません");
  render(<ArticleNotes notes={notes} />);
  screen.getByText("条文本文をもとにした解説で、正確な内容は条文本文を確認してください。");
  expect(screen.getAllByRole("heading").map(h => h.textContent)).toEqual([
    "要点", "現場での具体例", "関連する条文",
  ]);
  screen.getByText("要点の見本");
  screen.getByText("具体例の見本");
  screen.getByText("個別収録の見本");
  screen.getByText("全文収録の見本");
  expect(screen.getAllByRole("link").map(a => a.getAttribute("href"))).toEqual([
    "/law-navi/347M50002000032/563",
    "/law-navi/347M50002000032/34-2-3",
  ]);
  expect(screen.queryByText(/存在しない/)).toBeNull();
});

it("空の具体例とリンク先がない関連条文の見出しを省く", async () => {
  const notes = await loadSample("2");
  if (!notes) throw new Error("見本の解説がありません");
  render(<ArticleNotes notes={notes} />);
  expect(screen.getByRole("heading").textContent).toBe("要点");
});

it("空の解説、未収録の条、ファイルのない法令は解説なしとする", async () => {
  expect(await loadSample("3")).toBeNull();
  expect(await loadSample("4")).toBeNull();
  expect(await getArticleNotes("MISSING", "1")).toBeNull();
});
