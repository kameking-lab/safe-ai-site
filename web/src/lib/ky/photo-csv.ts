import { blank, markOf, type PhotoRecord } from "./photo-ky";

const head = [
  "作業日",
  "場所",
  "作業",
  "天気",
  "職長",
  "今日の行動目標",
  "優先",
  "危険",
  "印",
  "対策",
  "対策前 可能性",
  "対策前 重大性",
  "対策をした場合 可能性",
  "対策をした場合 重大性",
  "参加者",
  "今回の組に選ばなかった重大な候補",
  "作成",
];
/** 表計算ソフトが式として読まないように、引用符で包む。 */
function cell(value: string | number | null) {
  let v = value === null ? blank : String(value);
  if (/^[=+\-@\t\r]/u.test(v)) v = "'" + v;
  return '"' + v.replace(/"/g, '""') + '"';
}
/** 写真KYの記録を、1組1行のCSVに（Excel で開けるよう BOM と CRLF）。 */
export function photoCsv(records: PhotoRecord[]) {
  const rows = records.flatMap((r) =>
    r.items.map((h, i) => [
      r.workDate,
      r.areaLabel,
      r.work,
      r.weather,
      r.leader ?? "",
      r.goal ?? "",
      i + 1,
      h.hazard,
      markOf(h, r.sample),
      h.measure || blank,
      h.likelihood,
      h.severity,
      h.residualLikelihood,
      h.residualSeverity,
      r.participants.map((p) => p.name).join("、"),
      (r.skipped ?? []).map((s) => s.hazard).join("、"),
      new Date(r.createdAt).toLocaleString("ja-JP", { timeZone: "Asia/Tokyo" }),
    ]),
  );
  return (
    "\uFEFF" +
    [head, ...rows].map((row) => row.map(cell).join(",")).join("\r\n") +
    "\r\n"
  );
}
