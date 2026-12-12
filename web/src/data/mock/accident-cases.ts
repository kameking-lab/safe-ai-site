import type { AccidentCase, AccidentProvenance } from "@/lib/types/domain";
import { realAccidentCases } from "@/data/mock/real-accident-cases";
import { realAccidentCasesExtra } from "@/data/mock/real-accident-cases-extra";
import { realAccidentCasesExtra2 } from "@/data/mock/real-accident-cases-extra2";
import { realAccidentCasesExtra3 } from "@/data/mock/real-accident-cases-extra3";
import { realAccidentCasesDiverseIndustries } from "@/data/mock/real-accident-cases-diverse-industries";
import { realAccidentCases20242026 } from "@/data/mock/real-accident-cases-2024-2026";
import { realAccidentCases2025Preliminary } from "@/data/mock/real-accident-cases-2025-preliminary";
import { resolveAccidentProvenance } from "@/lib/accident-source";

function toSortKey(occurredOn: string | undefined): number {
  if (!occurredOn) return 0;
  const match = occurredOn.match(/(\d{4})\D*(\d{1,2})?\D*(\d{1,2})?/);
  if (!match) return 0;
  const year = Number(match[1] ?? 0);
  const month = Number(match[2] ?? 1);
  const day = Number(match[3] ?? 1);
  return year * 10000 + month * 100 + day;
}

function buildPublicDataset() {
  const records: AccidentCase[] = [];
  const excluded = { synthetic: 0, preliminary: 0 };
  for (const item of [
    ...realAccidentCases,
    ...realAccidentCasesExtra,
    ...realAccidentCasesExtra2,
    ...realAccidentCasesExtra3,
    ...realAccidentCasesDiverseIndustries,
    ...realAccidentCases20242026,
    ...realAccidentCases2025Preliminary,
  ]) {
    // 分析用に出典が一律 curated へ変換される前に、想定例を取り除く。
    const provenance = resolveAccidentProvenance(item);
    if (provenance === "synthetic" || provenance === "preliminary") {
      excluded[provenance] += 1;
      continue;
    }
    records.push({ ...item, provenance });
  }
  records.sort((a, b) => toSortKey(b.occurredOn) - toSortKey(a.occurredOn));
  return { records, excluded };
}

const { records, excluded } = buildPublicDataset();

/** 事例検索・分析・CSVで同じ公開範囲を使う。 */
export function getAccidentCasesDataset(): AccidentCase[] {
  return records;
}

export function getExcludedAccidentCounts() {
  return { ...excluded };
}

/** provenance ごとの件数集計（UI ディスクレーマー用） */
export function getAccidentProvenanceCounts(): Record<AccidentProvenance, number> {
  const counts: Record<AccidentProvenance, number> = { mhlw: 0, curated: 0, synthetic: 0, preliminary: 0 };
  for (const c of getAccidentCasesDataset()) {
    counts[c.provenance ?? "curated"] += 1;
  }
  return counts;
}

/** @deprecated getAccidentCasesDataset を推奨 */
export const accidentCasesMock = getAccidentCasesDataset();
