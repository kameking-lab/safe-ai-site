import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { VERIFIED_FATAL_RECORDS } from "@/lib/seo/fatal-records";
import FatalArchivePage, { generateStaticParams } from "./page";

describe("年別の死亡災害事例", () => {
  it.each(generateStaticParams())("$year 年の照合済み事例だけを事故の型別に集計する", async ({ year }) => {
    const records = VERIFIED_FATAL_RECORDS.filter((record) => String(record.year) === year);
    const page = await FatalArchivePage({ params: Promise.resolve({ year }) });
    const doc = new DOMParser().parseFromString(renderToStaticMarkup(page), "text/html");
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
