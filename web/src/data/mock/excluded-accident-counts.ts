import "server-only";
import { realAccidentCases } from "@/data/mock/real-accident-cases";
import { realAccidentCasesExtra } from "@/data/mock/real-accident-cases-extra";
import { realAccidentCasesExtra2 } from "@/data/mock/real-accident-cases-extra2";
import { realAccidentCasesExtra3 } from "@/data/mock/real-accident-cases-extra3";
import { realAccidentCasesDiverseIndustries } from "@/data/mock/real-accident-cases-diverse-industries";
import { realAccidentCases20242026 } from "@/data/mock/real-accident-cases-2024-2026";
import { realAccidentCases2025Preliminary } from "@/data/mock/real-accident-cases-2025-preliminary";
import { resolveAccidentProvenance } from "@/lib/accident-source";

// 公開用のクライアントバンドルに隔離中の本文を含めず、除外件数だけをAPIで利用する。
export function getExcludedAccidentCounts() {
  const excluded = { curated: 0, synthetic: 0, preliminary: 0 };
  for (const item of [
    ...realAccidentCases,
    ...realAccidentCasesExtra,
    ...realAccidentCasesExtra2,
    ...realAccidentCasesExtra3,
    ...realAccidentCasesDiverseIndustries,
    ...realAccidentCases20242026,
    ...realAccidentCases2025Preliminary,
  ]) {
    const provenance = resolveAccidentProvenance(item);
    if (provenance !== "mhlw") excluded[provenance] += 1;
  }
  return excluded;
}
