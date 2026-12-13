import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { LAW_NAVI_ENTRIES } from "@/lib/law-navi/permalink";
import { PlainLanguageSection } from "./plain-language-section";

const egovLawId = "347AC0000000057";
const entry = LAW_NAVI_ENTRIES.find(
  (e) => e.egovLawId === egovLawId && e.article.articleNum === "第119条",
);

it("罰則の参照先・省略範囲・確認ポイントを区別し、収録本文の変更時にすべて隠す", () => {
  if (!entry) throw new Error("安衛法第119条がありません");
  const { article } = entry;
  const { container, rerender } = render(
    <PlainLanguageSection egovLawId={egovLawId} article={article} />,
  );
  expect(screen.getByText(/第65条の3第1項、第65条の5/)).toBeTruthy();
  expect(container.textContent).not.toContain("第65条の4");
  expect(screen.getByRole("listitem").textContent).toContain("第20条から第25条");
  expect(screen.getByRole("heading", { name: "現場での確認ポイント" })).toBeTruthy();
  rerender(
    <PlainLanguageSection egovLawId={egovLawId} article={{ ...article, text: article.text + "改正" }} />,
  );
  expect(container.childElementCount).toBe(0);
});
