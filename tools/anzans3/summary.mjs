import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const directory = process.argv[2] ?? "C:/Users/kanet/20260522/codex-run-20261110/research/anzeval";
const number = (value, digits = 2) => Number.isFinite(value) ? value.toFixed(digits) : "—";
console.log("| 計測 | 版 | 設問 | 状態 | 回答／対象 | 正答／採点 | 部分正答 | 範囲外 成功／回答 | 途中切れ | 秒 中央／最大 | 入力／出力トークン | 推計USD／問 |");
console.log("| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |");
for (const phase of ["before", "after", "hydrogen"]) {
  const file = join(directory, `${phase}.json`);
  const report = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null;
  const label = report?.timingEnvironment === "mock-loopback" ? `${phase}（模擬）` : phase;
  const revision = report?.revision?.slice(0, 8) ?? "—";
  const status = report?.status ?? "未計測";
  for (const [group, row] of [["全51問", report?.measurement?.golden], ["元23問", report?.measurement?.original]]) {
    if (!row) {
      console.log(`| ${label} | ${revision} | ${group} | ${status} | — | — | — | — | — | — | — | — |`);
      continue;
    }
    console.log(`| ${label} | ${revision} | ${group} | ${status} | ` +
      `${row.questionCount - row.withoutHttpAnswer}/${row.questionCount} | ${row.correct}/${row.scorable} | ${row.partial} | ` +
      `${row.outOfScope.handled}/${row.outOfScope.total} | ${row.truncatedQuestions} | ` +
      `${number(row.medianSeconds)}/${number(row.maxSeconds)} | ` +
      `${number(row.meanInputTokens, 1)}/${number(row.meanOutputTokens, 1)} (${row.usageMeasuredQuestions}問) | ` +
      `${number(row.meanStandardCostUsd, 6)} |`);
  }
}
