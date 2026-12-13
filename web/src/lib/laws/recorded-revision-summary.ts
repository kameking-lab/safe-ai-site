import type { LawRevision, LawRevisionSummary } from "@/lib/types/domain";
import { curatedRevisionSummary } from "./curated-revision-summary";

// 解説がない場合は、選択した改正の詳細と同じ番号・日付に限定する。
export function recordedRevisionSummary(revision: LawRevision): LawRevisionSummary {
  return curatedRevisionSummary(revision) ?? {
    threeLineSummary: [
      `法令番号　${revision.revisionNumber}`,
      revision.publication_date ? `公布日　${revision.publication_date}` : `発行日　${revision.publishedAt}`,
      `施行日　${revision.enforcement_date || "未確認"}`,
    ],
    workplaceActions: [],
    targetIndustries: [],
  };
}
