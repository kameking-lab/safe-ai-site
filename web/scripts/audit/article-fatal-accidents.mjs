// web から node scripts/audit/article-fatal-accidents.mjs [保存した法令API応答.json]
// ネットワークアクセスなし。任意の応答ファイルがある場合は既存ETLで再現する。
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import {
  articleFatalAccidentMap as pairs,
  articleFatalAccidentStats,
  FATAL_ACCIDENT_LAW_REVISION,
  FATAL_ACCIDENT_LAW_SOURCE,
} from "../../src/data/article-fatal-accident-map.ts";
import { findSourceRegistryRecord } from "../../src/data/source-registry.ts";
import { getHazardType } from "../../src/lib/accidents/type-normalization.ts";
import { buildLaw } from "../etl/egov-fulltext-fetch.ts";
import { lawResponseXml } from "../etl/egov-law-response.ts";

const source = findSourceRegistryRecord(FATAL_ACCIDENT_LAW_SOURCE);
const lawId = new URL(source.url).pathname.split("/").at(-1);
const snapshot = JSON.parse(readFileSync(`src/data/laws-fulltext/${lawId}.json`, "utf8"));
assert.equal(snapshot.revisionId, FATAL_ACCIDENT_LAW_REVISION);
if (process.argv[2]) {
  const raw = readFileSync(process.argv[2]);
  assert.equal(createHash("sha256").update(raw).digest("hex"), source.hash);
  const law = buildLaw(lawId, lawResponseXml(raw.toString("utf8"), lawId));
  assert.equal(law.revisionId, snapshot.revisionId);
  assert.equal(law.sha256, snapshot.sha256);
  assert.deepEqual(law.articles, snapshot.articles);
}

// 検索用 compact.json との照合は Vitest 側で行い、ここでは取込時の個票を読む。
const years = new Set(pairs.map((pair) => pair.recordId.split("-")[0]));
for (const year of years) {
  const lines = readFileSync(`src/data/deaths-mhlw/records-${year}.jsonl`, "utf8");
  const records = lines
    .trim()
    .split(/\r?\n/)
    .map((line) => JSON.parse(line));
  for (const pair of pairs.filter((row) => row.recordId.startsWith(`${year}-`))) {
    const record = records.find((item) => item.id === pair.recordId);
    assert.equal(record?.accidentType.name, getHazardType(pair.hazard).mhlwLabel, pair.recordId);
    assert.ok(record.description.includes(pair.recordQuote), pair.recordId);
  }
}
console.log(articleFatalAccidentStats(pairs));
