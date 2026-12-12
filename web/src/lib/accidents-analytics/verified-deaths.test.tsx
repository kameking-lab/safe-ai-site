import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import data from "@/data/aggregates-mhlw/verified-deaths.json";
import evidence from "@/data/deaths-mhlw/verified-sources.json";
import type { Death } from "@/types/mhlw";
import { VerifiedAnalysis } from "@/components/fatal-accidents/verified-analysis";
import { normalizeHazardLabel } from "@/lib/accidents/type-normalization";
import { VERIFIED_FATAL_RECORDS as records, fatalRecordSource, getVerifiedFatalRecord } from "@/lib/seo/fatal-records";
import { verifiedFatalRecords } from "@/lib/seo/fatal-verification";
import { aggregateVerifiedDeaths } from "./verified-deaths";

describe("照合済み死亡災害の分析", () => {
  it("公開判定を共有し、元データから生成物を完全に再現できる", () => {
    expect(aggregateVerifiedDeaths(records, evidence)).toEqual(data);
    const changed = { ...records[0], month: records[0].month + 1 };
    expect(verifiedFatalRecords([changed], evidence)).toHaveLength(0);
    expect(() => aggregateVerifiedDeaths([records[0], records[0]], evidence)).toThrow(/重複/);
  });

  it("照合台帳・年次JSONLの同じ行から分類と発生状況を追跡できる", () => {
    for (const file of data.files) {
      const raw = readFileSync(`src/data/deaths-mhlw/records-${file.year}.jsonl`, "utf8");
      const entries: Death[] = raw.trim().split("\n").map((line) => JSON.parse(line));
      const byId = new Map(entries.map((row) => [row.id, row]));
      for (const record of records.filter((r) => r.year === file.year)) {
        const source = fatalRecordSource(record);
        const row = byId.get(record.id)!;
        expect(source.url).toBe(file.url);
        expect(source.position).toContain(String(source.row));
        expect(source.verifiedOn).toBe(data.verifiedOn);
        expect(source.archiveUrl).toBe(file.archiveUrl);
        expect(source.quote).toBe(row.accidentType.name);
        expect([row.year, row.month, row.description, row.industry.majorName, row.industry.mediumName,
          row.cause.majorName, row.workplaceSize, row.occurrenceTime]).toEqual([
          record.year, record.month, record.description, record.industry, record.industryMedium,
          record.cause, record.workplaceSize, record.occurrenceTime,
        ]);
      }
    }
  });

  it.each(["industry", "type"] as const)("%s 別の全セルと事例が公開個票に一致する", (axis: "industry" | "type") => {
    const names = (r: typeof records[number]) => axis === "industry"
      ? [r.industry, normalizeHazardLabel(r.type)] : [normalizeHazardLabel(r.type), r.industry];
    const sum = (rows: { count: number }[]) => rows.reduce((n, row) => n + row.count, 0);
    expect(sum(data[axis])).toBe(records.length);
    for (const profile of data[axis]) {
      const subset = records.filter((r) => names(r)[0] === profile.label);
      expect(profile.count).toBe(subset.length);
      expect(sum(profile.combinations)).toBe(subset.length);
      for (const cell of profile.combinations) {
        const matching = subset.filter((r) => names(r)[1] === cell.label && r.cause === cell.cause);
        expect(cell.count).toBe(matching.length);
        expect(matching.map((r) => r.id)).toContain(cell.exampleId);
        expect(getVerifiedFatalRecord(cell.exampleId)).toBeDefined();
      }
      for (const key of ["years", "months", "times", "sizes", "breakdown"] as const) {
        expect(sum(profile[key])).toBe(subset.length);
        for (const item of profile[key]) {
          const matching = subset.filter((r) => ({
            years: r.year + "年", months: r.month + "月", times: r.occurrenceTime,
            sizes: r.workplaceSize.replaceAll(",", ""), breakdown: names(r)[1],
          })[key] === (key === "sizes" ? item.label.replace(/人$/, "") : item.label));
          expect(item.count).toBe(matching.length);
          expect(item.share).toBe(Number((100 * matching.length / subset.length).toFixed(1)));
        }
      }
    }
  });

  it("破裂の事例では編集要約を引用せず、照合したExcelの原文と行番号を示す", () => {
    const record = getVerifiedFatalRecord("2020-D-000565")!;
    const html = renderToStaticMarkup(<VerifiedAnalysis axis="type" group="破裂" />);
    expect(html).toContain(`<blockquote cite="${fatalRecordSource(record).archiveUrl}"`);
    expect(html).toContain(record.description.slice(0, 95));
    expect(html).toContain("ID 565・567行目より抜粋");
  });

  it("全国の内訳をPDFの引用値・推移図と照合し、個票には加えない", () => {
    expect(data.total).toBe(records.length);
    for (const row of data.official) {
      const source = evidence.fatalStatistics.rows.find((r) => r.position === row.position);
      expect(row.people).toBe(Number(source?.quote));
      expect(row.page).toBe(source?.page);
    }
    for (const axis of ["industry", "type"]) {
      const rows = data.official.filter((r) => r.axis === axis);
      for (const year of new Set(rows.map((r) => r.year))) {
        const total = rows.filter((r) => r.year === year).reduce((n, r) => n + r.people, 0);
        expect(total).toBe(data.official.find((r) => r.year === year && r.axis === "annual")?.people);
      }
    }
  });

  it.each(["industry", "type"] as const)("%s の選択先にグラフ・個票・原典・限界を表示する", (axis: "industry" | "type") => {
    const profile = data[axis][1];
    const html = renderToStaticMarkup(<VerifiedAnalysis axis={axis} group={profile.label} />);
    expect(html).toContain("<svg");
    expect(html).toContain(`${profile.label}の内訳`);
    expect(html).toContain(data.source.url);
    expect(html).toContain("発生率");
    expect(html).toContain("原票値 0（意味未確認）");
    expect(html).toContain("災害のもとになった機械や装置");
    expect(html).toContain(data.causeDefinition.url);
    expect(html).toContain(data.verifiedOn);
    for (const file of data.files) {
      expect(html).toContain(`href="${file.url}"`);
      expect(html).toContain(`href="${file.archiveUrl}"`);
    }
    for (const row of profile.combinations) expect(html).toContain(`/fatal-accidents/${row.exampleId}`);
  });
});
