import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ChemicalDetailPage, { generateMetadata } from "./page";

describe("/chemical-database/[cas] metadata", () => {
  // 2026-12-12 確認 https://www.chem-info.nite.go.jp/chem/ghs/m-nite-108-88-3.html
  it("uses a concise chemical title and leaves the site name to the root template", async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ cas: "108-88-3" }),
    });

    expect(metadata.title).toBe("トルエン（CAS 108-88-3）｜化学物質DB");
    expect(metadata.title).not.toContain("安全AIポータル");
  });
});

it("詳細と説明文の両方で別画面での評価とデータ不足時の制約を案内する", async () => {
  const params = Promise.resolve({ cas: "108-88-3" });
  const metadata = await generateMetadata({ params });
  const { container, getByRole } = render(await ChemicalDetailPage({ params }));
  for (const text of [metadata.description, container.textContent]) {
    expect(text).toContain("別画面");
    expect(text).toMatch(/物性データ.*不足.*評価できない項目/);
  }
  expect(getByRole("link", { name: "評価画面へ" }).getAttribute("href"))
    .toBe("/chemical-ra?cas=108-88-3");
});

it("全角数字と空白を正規化し、説明文にもCAS番号を含める", async () => {
  const metadata = await generateMetadata({ params: Promise.resolve({ cas: " １０８-８８-３ " }) });
  expect(metadata.alternates?.canonical).toBe("/chemical-database/108-88-3");
  expect(metadata.description).toContain("CAS 108-88-3");
});

it("掲載対象の全物質でタイトル・説明文・正規URLがそれぞれ一意になる", async () => {
  const { CONCENTRATION_LIMITS } = await import("@/lib/mhlw-chemicals");
  const { isIndexableChemical } = await import("@/lib/seo/index-quality");
  const entries = Object.entries(CONCENTRATION_LIMITS.substances)
    .filter(([cas, entry]) => isIndexableChemical(cas, entry));
  const pages = await Promise.all(entries.map(([cas]) =>
    generateMetadata({ params: Promise.resolve({ cas }) }),
  ));
  expect(pages.length).toBeGreaterThan(0);
  const mismatches = entries.filter(([, entry], index) =>
    pages[index].description?.includes("GHS区分") !==
      Object.values(entry.niteGhsClassifications ?? {}).some(Boolean),
  );
  expect(mismatches.map(([cas]) => cas)).toEqual([]);
  expect(new Set(pages.map((page) => page.title)).size).toBe(entries.length);
  expect(new Set(pages.map((page) => page.description)).size).toBe(entries.length);
  expect(new Set(pages.map((page) => page.alternates?.canonical)).size).toBe(entries.length);
});
