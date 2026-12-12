// web から node scripts/audit/article-fatal-accidents.mjs [台帳の法令API応答.json [更新候補の応答.json]]
// ネットワークアクセスなし。任意の応答ファイルがある場合は既存ETLで再現する。
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import {
  articleFatalAccidentMap as pairs,
  articleFatalAccidentStats,
  PROVISION_HASHES,
  FATAL_ACCIDENT_LAW_SOURCE,
} from "../../src/data/article-fatal-accident-map.ts";
import { findSourceRegistryRecord } from "../../src/data/source-registry.ts";
import { getHazardType } from "../../src/lib/accidents/type-normalization.ts";
import { buildLaw } from "../etl/egov-fulltext-fetch.ts";
import { lawResponseXml } from "../etl/egov-law-response.ts";

const source = findSourceRegistryRecord(FATAL_ACCIDENT_LAW_SOURCE);
const lawId = new URL(source.url).pathname.split("/").at(-1);
const snapshot = JSON.parse(readFileSync(`src/data/laws-fulltext/${lawId}.json`, "utf8"));
// 収録版が更新されても、台帳の応答と収録本文の双方を条ごとに照合する。
function checkArticles(law) {
  for (const pair of pairs) {
    const article = law.articles.find((a) => a.articleNum === pair.articleNum);
    assert.ok(article && !article.isDeleted, pair.articleNum);
    assert.equal(createHash("sha256").update(article.text).digest("hex"), PROVISION_HASHES[pair.articleNum], pair.articleNum);
    const paragraph = article.paragraphs.find((p) => p.num === pair.paragraph);
    const part = pair.item ? paragraph?.items?.find((item) => item.num === pair.item) : paragraph;
    assert.ok(part?.text.includes(pair.quote), pair.articleNum);
  }
}
checkArticles(snapshot);
if (process.argv[2]) {
  const raw = readFileSync(process.argv[2]);
  assert.equal(createHash("sha256").update(raw).digest("hex"), source.hash);
  const law = buildLaw(lawId, lawResponseXml(raw.toString("utf8"), lawId));
  checkArticles(law);
  if (process.argv[3]) {
    const candidate = readFileSync(process.argv[3], "utf8");
    checkArticles(buildLaw(lawId, lawResponseXml(candidate, lawId)));
  }
  if (law.revisionId === snapshot.revisionId) {
    assert.equal(law.sha256, snapshot.sha256);
    assert.deepEqual(law.articles, snapshot.articles);
  }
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
    assert.ok(record.description.includes(pair.recordKeyword), pair.recordId);
  }
}
console.log(articleFatalAccidentStats(pairs));
