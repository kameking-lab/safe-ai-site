import "server-only";
import { verifiedFatalRecords, type RecordEvidence, type VerifiedFatalRecord } from "./fatal-verification";
import compact from "@/data/deaths-mhlw/compact.json";
import evidence from "@/data/deaths-mhlw/verified-sources.json";
import { withoutEmergencyNumberSentences } from "@/lib/accident-news/public-record-display";

export type { VerifiedFatalRecord };
const recordEvidence: Record<string, RecordEvidence> = evidence.records;
const sourceFiles = new Map(evidence.files.map((file) => [file.year, file]));
export const FATAL_RECORDS_VERIFIED_ON = evidence.verifiedOn;

export const VERIFIED_FATAL_RECORDS = verifiedFatalRecords(compact.entries, evidence);
export const VERIFIED_FATAL_RECORD_YEARS = [
  ...new Set(VERIFIED_FATAL_RECORDS.map((record) => record.year)),
].sort((a, b) => b - a);

const byId = new Map(VERIFIED_FATAL_RECORDS.map((record) => [record.id, record]));
export function getVerifiedFatalRecord(id: string) { return byId.get(id); }
export function fatalRecordSource(record: VerifiedFatalRecord) {
  const file = sourceFiles.get(record.year);
  const row = recordEvidence[record.id];
  if (!file || !row) throw new Error("Verified fatal record source is missing");
  return {
    ...file, ...row,
    position: `シート1・${row.row}行目（事故の型）`,
    quote: record.type,
    localRetrievedOn: evidence.localRetrievedOn,
    verifiedOn: evidence.verifiedOn, termsUrl: evidence.termsUrl,
  };
}
export function fatalRecordDescription(record: VerifiedFatalRecord): string {
  return withoutEmergencyNumberSentences(record.description);
}

export function fatalRecordTitle(record: VerifiedFatalRecord): string {
  const summary = fatalRecordDescription(record).replace(/\s+/gu, " ").trim();
  return `${record.year}年・${record.type ?? "死亡災害"}｜${summary.slice(0, 45)}${summary.length > 45 ? "…" : ""}（${record.id}）`;
}
