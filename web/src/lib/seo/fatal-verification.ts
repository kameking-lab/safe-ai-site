import { createHash } from "node:crypto";
import type compact from "../../data/deaths-mhlw/compact.json";

export type VerifiedFatalRecord = (typeof compact.entries)[number];
export type RecordEvidence = { row: number; officialId: string; sha256: string };
export const MIN_FATAL_DESCRIPTION_LENGTH = 80;

function digest(record: VerifiedFatalRecord): string {
  return createHash("sha256").update(JSON.stringify([
    record.id, record.year, record.month, record.description, record.industry,
    record.industryMedium, record.cause, record.type, record.workplaceSize, record.occurrenceTime,
  ])).digest("hex");
}

/** 詳細ページと統計ETLの共通の公開条件。照合後の編集は再照合まで対象外。 */
export function verifiedFatalRecords(
  entries: VerifiedFatalRecord[],
  evidence: { files: { year: number }[]; records: Record<string, RecordEvidence> },
) {
  const years = new Set(evidence.files.map((file) => file.year));
  return entries.filter((record) =>
    record.description.trim().length >= MIN_FATAL_DESCRIPTION_LENGTH &&
    Boolean(record.type && record.industry) && years.has(record.year) &&
    evidence.records[record.id]?.sha256 === digest(record),
  );
}
