import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FATAL_ARCHIVE_UPDATED_ON, FATAL_RECORDS_VERIFIED_ON, VERIFIED_FATAL_RECORDS, fatalRecordSource } from "@/lib/seo/fatal-records";
import { GET as fatalSitemap } from "@/app/sitemap-fatal-accidents.xml/route";
import FatalArchivePage, { generateStaticParams } from "./page";

describe("年別の死亡災害事例", () => {
  it("サイトマップでは個票の照合日と年別ページの更新日を区別する", async () => {
    const xml = await fatalSitemap().text();
    expect(xml).toContain(`/fatal-accidents/${VERIFIED_FATAL_RECORDS[0].id}</loc><lastmod>${FATAL_RECORDS_VERIFIED_ON}</lastmod>`);
    for (const { year } of generateStaticParams()) {
      expect(xml).toContain(`/fatal-accidents/archive/${year}</loc><lastmod>${FATAL_ARCHIVE_UPDATED_ON}</lastmod>`);
    }
  });

  it.each(generateStaticParams())("$year 年の事例一覧には再照合できた年だけ内訳を掲載する", async ({ year }) => {
    const records = VERIFIED_FATAL_RECORDS.filter((record) => String(record.year) === year);
    const page = await FatalArchivePage({ params: Promise.resolve({ year }) });
    const doc = new DOMParser().parseFromString(renderToStaticMarkup(page), "text/html");
    expect(doc.querySelector("header a")?.getAttribute("href")).toBe(fatalRecordSource(records[0]).url);
    expect(doc.querySelectorAll("ul li")).toHaveLength(records.length);
    if (year === "2023") {
      expect(doc.querySelector("dl")).toBeNull();
      expect(doc.body.textContent).not.toContain("掲載事例に多い事故の型");
      return;
    }
    const counts = Array.from(new Set(records.map((record) => record.type)), (type) =>
      records.filter((record) => record.type === type).length,
    );
    const rows = Array.from(doc.querySelectorAll("dl > div"));
    expect(rows.map((row) => parseInt(row.querySelector("dd")!.textContent, 10)))
      .toEqual(counts.sort((a, b) => b - a).slice(0, 3));
    for (const row of rows) {
      const type = row.querySelector("dt")?.textContent;
      const count = records.filter((record) => record.type === type).length;
      expect(row.querySelector("dd")?.textContent).toBe(`${count}件`);
    }
  });
});
