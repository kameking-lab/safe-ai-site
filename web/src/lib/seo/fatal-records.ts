import "server-only";
import { articleFatalAccidentMap } from "@/data/article-fatal-accident-map";
import { verifiedFatalRecords, type RecordEvidence, type VerifiedFatalRecord } from "./fatal-verification";
import compact from "@/data/deaths-mhlw/compact.json";
import evidence from "@/data/deaths-mhlw/verified-sources.json";
import { withoutEmergencyNumberSentences } from "@/lib/accident-news/public-record-display";

export type { VerifiedFatalRecord };
const recordEvidence: Record<string, RecordEvidence> = evidence.records;
const sourceFiles = new Map(evidence.files.map((file) => [file.year, file]));
// 個票から分析への導線追加（8557036）と、個票・年別一覧への原典保存版の追加。再照合だけでは更新しない。
export const FATAL_RECORDS_UPDATED_ON = "2026-12-12";
export const FATAL_RECORDS_VERIFIED_ON = evidence.verifiedOn;
// 年別ページの本文更新日。個票の原典照合日とは分ける。
const archiveEditedOn = "2026-12-12";
export const FATAL_ARCHIVE_UPDATED_ON =
  FATAL_RECORDS_VERIFIED_ON > archiveEditedOn ? FATAL_RECORDS_VERIFIED_ON : archiveEditedOn;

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
    verifiedOn: evidence.verifiedOn, termsUrl: evidence.termsUrl,
  };
}
// 比較対象の個票は、見出し・メタデータにも公表資料から確認できた要約を使う。
const caseSummaries = new Map(articleFatalAccidentMap.map((entry) => [entry.recordId, entry]));
export function fatalCaseSummary(record: VerifiedFatalRecord) {
  return caseSummaries.get(record.id);
}
export function fatalRecordDescription(record: VerifiedFatalRecord): string {
  return fatalCaseSummary(record)?.summary ?? withoutEmergencyNumberSentences(record.description);
}

export function fatalRecordTitle(record: VerifiedFatalRecord): string {
  const summary = fatalRecordDescription(record).replace(/\s+/gu, " ").trim();
  return `${record.year}年・${record.type ?? "死亡災害"}｜${summary.slice(0, 45)}${summary.length > 45 ? "…" : ""}（${record.id}）`;
}
