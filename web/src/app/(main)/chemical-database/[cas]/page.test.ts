import { describe, expect, it } from "vitest";
import { generateMetadata } from "./page";

describe("/chemical-database/[cas] metadata", () => {
  it("uses a concise chemical title and leaves the site name to the root template", async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ cas: "108-88-3" }),
    });

    expect(metadata.title).toBe("トルエン（CAS 108-88-3）｜化学物質DB");
    expect(metadata.title).not.toContain("安全AIポータル");
  });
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
  expect(new Set(pages.map((page) => page.title)).size).toBe(entries.length);
  expect(new Set(pages.map((page) => page.description)).size).toBe(entries.length);
  expect(new Set(pages.map((page) => page.alternates?.canonical)).size).toBe(entries.length);
});
