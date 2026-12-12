import { normalizeHazardLabel } from "../accidents/type-normalization.ts";
import { normalizeOccurrenceTimeBucket, normalizeWorkplaceSize } from "./buckets.ts";
import { MIN_FATAL_DESCRIPTION_LENGTH, type VerifiedFatalRecord } from "../seo/fatal-verification.ts";
import type sources from "../../data/deaths-mhlw/verified-sources.json";

type Axis = "industry" | "type";
type Row = ReturnType<typeof classify>;

function classify(record: VerifiedFatalRecord) {
  return {
    id: record.id,
    industry: record.industry,
    type: normalizeHazardLabel(record.type),
    cause: record.cause || "記載なし",
    year: record.year + "年",
    month: record.month ? record.month + "月" : "記載なし",
    time: normalizeOccurrenceTimeBucket(record.occurrenceTime) ?? "記載なし",
    size: normalizeWorkplaceSize(record.workplaceSize?.replaceAll(",", "")) ?? "記載なし",
  };
}

function counts(rows: Row[], key: keyof Row, labels?: string[]) {
  const groups = Map.groupBy(rows, (row) => row[key]);
  const names = labels ?? [...groups.keys()].sort((a, b) =>
    groups.get(b)!.length - groups.get(a)!.length || (a < b ? -1 : 1),
  );
  return names.map((label) => {
    const count = groups.get(label)?.length ?? 0;
    return { label, count, share: Number((count * 100 / rows.length).toFixed(1)) };
  });
}

function combinations(rows: Row[], axis: Axis) {
  const other = axis === "industry" ? "type" : "industry";
  const groups = Map.groupBy(rows, (row) => JSON.stringify([row[other], row.cause]));
  return [...groups.values()].map((items) => {
    // 同じ組合せでも別の事例をたどれるよう、各方向でID順の両端から選ぶ。
    const example = axis === "industry" ? items.at(-1)! : items[0];
    return {
      label: example[other], cause: example.cause, count: items.length, exampleId: example.id,
    };
  }).sort((a, b) => b.count - a.count);
}

export function aggregateVerifiedDeaths(records: VerifiedFatalRecord[], evidence: typeof sources) {
  if (!records.length || new Set(records.map((r) => r.id)).size !== records.length) {
    throw new Error("集計対象なし、または個票ID重複");
  }
  const rows = records.map(classify).sort((a, b) => a.id < b.id ? -1 : 1);
  const domain = (key: keyof Row) => [...new Set(rows.map((r) => r[key]))]
    .sort((a, b) => (parseInt(a) || 0) - (parseInt(b) || 0));
  const years = domain("year");
  const months = domain("month");
  const times = domain("time");
  const sizes = domain("size");
  function profiles(axis: Axis) {
    const grouped = Map.groupBy(rows, (r) => r[axis]);
    return counts(rows, axis).map((summary) => {
      const subset = grouped.get(summary.label)!;
      return {
        ...summary,
        years: counts(subset, "year", years),
        months: counts(subset, "month", months),
        times: counts(subset, "time", times),
        sizes: counts(subset, "size", sizes),
        breakdown: counts(subset, axis === "industry" ? "type" : "industry"),
        combinations: combinations(subset, axis),
      };
    });
  }
  const { rows: quotes, ...source } = evidence.fatalStatistics;
  const official = quotes.map(({ quote, ...item }) => {
    if (!/^\d+$/u.test(quote)) throw new Error(item.position);
    return { ...item, people: Number(quote) };
  });
  return {
    total: rows.length, minimumLength: MIN_FATAL_DESCRIPTION_LENGTH,
    verifiedOn: evidence.verifiedOn, causeDefinition: evidence.causeDefinition,
    files: evidence.files.map(({ year, url, archiveUrl }) => ({ year, url, archiveUrl })),
    source, official,
    years: counts(rows, "year", years),
    industry: profiles("industry"), type: profiles("type"),
  };
}
