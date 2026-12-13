import type { LawRevision } from "@/lib/types/domain";

export function hasCuratedSummary(revision: LawRevision): boolean {
  const regulation = revision.id === "lr-egov-347M50002000032-20261001" &&
    revision.revisionNumber === "令和八年厚生労働省令第百十六号";
  const act = revision.id === "lr-egov-347AC0000000057-20261001" &&
    revision.revisionNumber === "令和七年法律第三十三号";
  return (regulation || act) && revision.enforcement_date === "2026-10-01";
}
