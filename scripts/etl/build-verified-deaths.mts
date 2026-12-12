// node scripts/etl/build-verified-deaths.mts [--check]
import { readFileSync, writeFileSync } from "node:fs";
import compact from "../../web/src/data/deaths-mhlw/compact.json" with { type: "json" };
import evidence from "../../web/src/data/deaths-mhlw/verified-sources.json" with { type: "json" };
import { verifiedFatalRecords } from "../../web/src/lib/seo/fatal-verification.ts";
import { aggregateVerifiedDeaths } from "../../web/src/lib/accidents-analytics/verified-deaths.ts";

const records = verifiedFatalRecords(compact.entries, evidence);
const result = aggregateVerifiedDeaths(records, evidence);
const dest = new URL("../../web/src/data/aggregates-mhlw/verified-deaths.json", import.meta.url);
const json = JSON.stringify(result, null, 2) + "\n";
if (process.argv.includes("--check")) {
  if (readFileSync(dest, "utf8") !== json) throw new Error("照合済み死亡災害の集計を再生成してください");
} else {
  writeFileSync(dest, json);
}
console.log({ total: result.total, industries: result.industry.length, types: result.type.length,
  combinations: result.industry.reduce((n, p) => n + p.combinations.length, 0) });
