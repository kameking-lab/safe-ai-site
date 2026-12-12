import { readFileSync } from "node:fs";
import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { resolveLawNaviEntry } from "@/lib/law-navi/permalink";
import { getArticleNotes } from "@/lib/revamp2/articleNotes";
import { ArticleNotes } from "./ArticleNotes";

vi.mock("node:fs", { spy: true });

const lawId = "347M50002000032";

function resolveArticle(artSlug: string) {
  const entry = resolveLawNaviEntry(lawId, artSlug);
  if (!entry) throw new Error(`条文がありません: ${artSlug}`);
  return entry;
}

function loadSample(slug: string, directory = "__fixtures__") {
  const cwd = vi.spyOn(process, "cwd").mockReturnValue(`${import.meta.dirname}/${directory}`);
  try {
    return getArticleNotes({ entry: resolveArticle(slug), isDeleted: false });
  } finally {
    cwd.mockRestore();
  }
}

it("注記と解説を表示し、個別収録・全文収録の実在するページだけにリンクする", async () => {
  const notes = await loadSample("552");
  if (!notes) throw new Error("見本の解説がありません");
  render(<ArticleNotes notes={notes} />);
  screen.getByText(/適用条件や例外は原文で確認してください/);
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
    "https://laws.e-gov.go.jp/law/347M50002000032",
  ]);
  expect(screen.queryByText(/存在しない|削除条/)).toBeNull();
});

it("空の具体例とリンク先がない関連条文の見出しを省く", async () => {
  const notes = await loadSample("563");
  if (!notes) throw new Error("見本の解説がありません");
  render(<ArticleNotes notes={notes} />);
  expect(screen.getByRole("heading").textContent).toBe("要点");
});

it("空の解説、未収録の条、ファイルのない法令は解説なしとする", async () => {
  expect(await loadSample("574")).toBeNull();
  expect(await loadSample("352")).toBeNull();
  expect(await loadSample("563", "missing")).toBeNull();
});

it.each([["563", "574"], ["574", "563"]])("公開用の第%s条に出典・版・確認日と関連条文を表示する", async (slug, related) => {
  const entry = resolveArticle(slug);
  const notes = await getArticleNotes({ entry, isDeleted: false });
  if (!notes) throw new Error("公開用の解説がありません");
  render(<ArticleNotes notes={notes} />);
  screen.getByText(notes.points[0]);
  screen.getByText(notes.examples[0]);
  screen.getByText(`照合した版 ${entry.article.sourceRevisionId}`);
  expect(screen.getByText("2026-12-12").getAttribute("datetime")).toBe(notes.checkedAt);
  expect(screen.getByRole("link", { name: /出典/ }).getAttribute("href")).toBe(entry.article.sourceUrl);
  expect(notes.related.map(item => item.path)).toEqual([resolveArticle(related).path]);
});

it("削除条、未検証の本文、版や出典が変わった本文には解説を出さない", async () => {
  const entry = resolveArticle("563");
  expect(await getArticleNotes({ entry, isDeleted: true })).toBeNull();
  for (const change of [
    { verificationStatus: undefined },
    { sourceRevisionId: "mismatch" },
    { sourceUrl: undefined },
  ]) {
    const article = { ...entry.article, ...change };
    expect(await getArticleNotes({ entry: { ...entry, article }, isDeleted: false })).toBeNull();
  }
});

it.each(["{", "[]", "null"])("不正なファイル %s でも条文ページの生成を妨げない", async raw => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  try {
    vi.mocked(readFileSync).mockReturnValueOnce(raw);
    await expect(loadSample("563", `invalid-${raw}`)).resolves.toBeNull();
    expect(warn).toHaveBeenCalledOnce();
  } finally {
    warn.mockRestore();
  }
});

it("出典や確認日の欠けた解説は表示しない", async () => {
  vi.mocked(readFileSync).mockReturnValueOnce(JSON.stringify({ "563": { points: ["要点の見本"] } }));
  expect(await loadSample("563", "no-source")).toBeNull();
});
