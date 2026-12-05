/**
 * 生成品質evalの実機測定ハーネス（診断04 T7の「chatbot-eval-phase2」実行体）。
 *
 * Gemini実応答（またはRAG degraded応答）を /api/chatbot へ直叩きし、
 * chatbot-genquality-scorer で機械採点してレポートJSONを書き出す。
 * 外部生成を使うため、通常の `npm run test` では全skipされる。
 * Actionsの計測はジョブ内のループバックサーバーだけを対象とする。
 *
 * 実行方法（推奨: scripts/chatbot-eval-phase2.ts 経由 = npm run eval:chatbot-gen）:
 *   CHATBOT_GENQUALITY_LIVE=1 npx vitest run chatbot-genquality-live
 *
 * 環境変数:
 *   CHATBOT_GENQUALITY_LIVE=1     … 実行ゲート（未設定ならskip）
 *   CHATBOT_EVAL_BASE_URL         … 対象環境（default http://127.0.0.1:3000）
 *   CHATBOT_GENQUALITY_INPUT      … 過去レポートJSONを再採点（fetchなし・注入実証用）
 *   CHATBOT_GENQUALITY_OUT        … レポート出力先（default .genquality/chatbot-genquality-latest.json）
 *   CHATBOT_EVAL_INTERVAL_MS      … 質問間隔ms（default 4000。51問化後の本番実測は
 *                                   IPレート制限40回/10分に収まるよう16000を推奨）
 */

import { describe, it, expect } from "vitest";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { GEMINI_FLASH_MODEL } from "@/lib/gemini-model";
import {
  scoreGenQuality,
  summarizeScores,
  type GenQualityResponse,
  type GenQualityScore,
  type GenQualitySummary,
} from "@/lib/chatbot-genquality-scorer";
import { GEN_QUALITY_CASES, type GenQualityCase } from "@/lib/chatbot-genquality.fixture";

const LIVE = process.env.CHATBOT_GENQUALITY_LIVE === "1";
const BASE_URL = process.env.CHATBOT_EVAL_BASE_URL || "http://127.0.0.1:3000";
const INPUT = process.env.CHATBOT_GENQUALITY_INPUT;
const TRACE = process.env.CHATBOT_EVAL_TRACE;
const ORIGINAL = process.env.CHATBOT_EVAL_ORIGINAL;
const OUT = resolve(
  process.env.CHATBOT_GENQUALITY_OUT || ".genquality/chatbot-genquality-latest.json"
);
// 診断04の本番プローブと同じ4秒が既定。51問体制の本番実測は10分40回の
// IPレート制限（chatbot-rate-limit.ts）に接触するため間隔を env で広げられる
const INTERVAL_MS = Number(process.env.CHATBOT_EVAL_INTERVAL_MS || 4000);
// 429（レート制限）時は Retry-After を尊重して1回だけ再試行する
const RATE_LIMIT_RETRIES = 1;

const spotlight: GenQualityCase[] = [
  {
    id: "AZ01", question: "足場の手すりの高さは何センチ以上必要ですか",
    mustInclude: [["85", "８５"], ["35", "３５"], ["50", "５０"]],
    goldCitations: [{ lawShort: "安衛則", articleNum: "第563条" }],
  },
  {
    id: "AZ02", question: "電気作業の資格は？",
    mustInclude: [["電気工事士"], ["特別教育", "特別の教育"]],
    goldCitations: [{ lawShort: "安衛則", articleNum: "第36条" }, { lawShort: "電気工事士法", articleNum: "第3条" }],
  },
  {
    id: "AZ03", question: "フォークリフトの資格は？",
    mustInclude: [["1トン", "1t", "１トン"], ["技能講習"], ["特別教育", "特別の教育"]],
    goldCitations: [{ lawShort: "安衛法", articleNum: "第61条" }, { lawShort: "安衛則", articleNum: "第36条" }],
  },
  {
    id: "AZ04", question: "足場の手すりは？",
    mustInclude: [["85", "８５"], ["35", "３５"], ["50", "５０"], ["わく組", "枠組"]],
    goldCitations: [{ lawShort: "安衛則", articleNum: "第563条" }],
  },
].map<GenQualityCase>((question) => ({ ...question, category: "in-scope", diagVerdict: "未", expectRetrievable: true }));

type ProviderTrace = {
  model?: string;
  evidence: string | null;
  status: number;
  keyRejected: boolean;
};

export type GenQualityRunResult = {
  id: string;
  category: GenQualityCase["category"];
  diagVerdict: GenQualityCase["diagVerdict"];
  question: string;
  httpStatus: number;
  /** 送信から本文の受信完了まで（429 の待ち時間は含めない） */
  elapsedMs?: number;
  /** API が返した citation 検証結果。生成経路の判定は provider と併せて行う。 */
  citationLayer2Status?: string | null;
  verifiedLeadStatus?: string | null;
  aiText?: "accepted" | "warned" | "rejected" | "provider-error" | "cached" | "template" | "unavailable";
  firstSentencePass?: boolean;
  provider?: ProviderTrace[];
  verdict: GenQualityScore["verdict"];
  checks: GenQualityScore["checks"];
  failures: string[];
  confidence?: string;
  confidenceScore?: number;
  /** 再採点と診断のため、APIのJSONをそのまま保持する。 */
  response: GenQualityResponse;
};

type MeasurementSummary = GenQualitySummary & {
  withoutHttpAnswer: number;
  medianSeconds: number | null;
  maxSeconds: number | null;
};

export type GenQualityReport = {
  generated_at: string;
  base_url: string;
  mode: "live" | "rescore";
  model?: string;
  revision?: string;
  timingEnvironment?: "github-actions-loopback";
  status?: "completed" | "gemini-key-rejected" | "generation-unobserved";
  summary: GenQualitySummary;
  measurement?: { golden: MeasurementSummary; original: MeasurementSummary };
  results: GenQualityRunResult[];
  spotlight?: GenQualityRunResult[];
};

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function readTrace(): ProviderTrace[] {
  if (!TRACE || !existsSync(TRACE)) return [];
  return readFileSync(TRACE, "utf8").trim().split("\n").filter(Boolean).map((line) => JSON.parse(line) as ProviderTrace);
}

async function probeOne(tc: GenQualityCase) {
  const traceStart = readTrace().length;
  let res: Response;
  let started = 0;
  for (let attempt = 0; ; attempt++) {
    started = Date.now();
    res = await fetch(`${BASE_URL}/api/chatbot`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: tc.question, privacyConfirmed: true }),
      redirect: "error",
      signal: AbortSignal.timeout(90_000),
    });
    if (res.status !== 429 || TRACE || attempt >= RATE_LIMIT_RETRIES) break;
    // IPレート制限: Retry-After（秒）を待ってから1回だけ再試行
    const retryAfterSec = Number(res.headers.get("Retry-After") || 60);
    console.warn(`[genquality] ${tc.id} 429 rate-limited: ${retryAfterSec}s 待って再試行`);
    await sleep(Math.min(retryAfterSec, 600) * 1000);
  }
  const text = await res.text();
  const elapsedMs = Date.now() - started;
  let resp: GenQualityResponse;
  try {
    resp = JSON.parse(text) as GenQualityResponse;
  } catch {
    resp = { answer: "", rawBody: text } as GenQualityResponse;
  }
  const layer2 = res.headers.get("X-Citation-Layer2-Status");
  const provider = readTrace().slice(traceStart);
  const aiText: GenQualityRunResult["aiText"] =
    res.status !== 200 ? "unavailable" :
    res.headers.get("X-Cache-Hit") === "true" ? "cached" :
    layer2 === "passed" ? "accepted" :
    layer2 === "warned" ? "warned" :
    provider.some((call) => call.status < 200 || call.status >= 300) ? "provider-error" :
    layer2 === "evidence-only" && (!TRACE || provider.length > 0) ? "rejected" : "template";
  return {
    status: res.status,
    elapsedMs,
    layer2,
    verifiedLeadStatus: res.headers.get("X-Legal-Lead-Status"),
    aiText,
    provider,
    resp,
  };
}

function scoreResponse(tc: GenQualityCase, resp: GenQualityResponse) {
  return scoreGenQuality(tc, { ...resp, answer: typeof resp?.answer === "string" ? resp.answer : "" });
}

function spotlightLeadPass(tc: GenQualityCase, resp: GenQualityResponse & { directAnswer?: string }) {
  const lead = (resp.directAnswer ?? resp.answer ?? "").replace(/^結論\s*/u, "").split("。", 1)[0] ?? "";
  return tc.mustInclude.every((alternatives) =>
    alternatives.some((phrase) => lead.normalize("NFKC").includes(phrase.normalize("NFKC"))),
  );
}

function summarizeMeasurement(cases: GenQualityCase[], results: GenQualityRunResult[], scores: GenQualityScore[]): MeasurementSummary {
  const answered = new Set(results.filter((result) => result.httpStatus === 200).map((result) => result.id));
  const times = results.flatMap((result) => answered.has(result.id) && result.elapsedMs !== undefined ? [result.elapsedMs / 1000] : []).sort((a, b) => a - b);
  const middle = Math.floor(times.length / 2);
  return {
    ...summarizeScores(cases.filter((tc) => answered.has(tc.id)), scores),
    withoutHttpAnswer: cases.length - answered.size,
    medianSeconds: times.length ? (times[middle]! + times[Math.floor((times.length - 1) / 2)]!) / 2 : null,
    maxSeconds: times.at(-1) ?? null,
  };
}

describe.runIf(LIVE)("生成品質eval 実機測定（51問golden）", () => {
  it(
    `${GEN_QUALITY_CASES.length}問を採点しレポートを出力する（${INPUT ? "再採点" : BASE_URL}）`,
    { timeout: 45 * 60 * 1000 },
    async () => {
      const results: GenQualityRunResult[] = [];
      let keyRejected = false;
      const cases = TRACE && !INPUT ? [...spotlight, ...GEN_QUALITY_CASES] : GEN_QUALITY_CASES;

      if (TRACE && !INPUT) {
        const base = new URL(BASE_URL);
        expect(base.protocol === "http:" && base.hostname === "127.0.0.1" && !base.username && !base.password,
          "Actions の生成計測先は HTTP ループバックに限定").toBe(true);
      }

      if (INPUT) {
        // 再採点モード: 過去の生応答を採点し直す（採点器の変更検証・誤答注入実証用）
        const prev = JSON.parse(readFileSync(resolve(INPUT), "utf8")) as GenQualityReport;
        for (const tc of GEN_QUALITY_CASES) {
          const prevResult = prev.results.find((r) => r.id === tc.id);
          if (!prevResult) throw new Error(`入力レポートに ${tc.id} がない: ${INPUT}`);
          const score = scoreResponse(tc, prevResult.response);
          results.push({ ...prevResult, verdict: score.verdict, checks: score.checks, failures: score.failures });
        }
      } else {
        for (const [index, tc] of cases.entries()) {
          let status = 0;
          let resp: GenQualityResponse = { answer: "" };
          let elapsedMs: number | undefined;
          let layer2: string | null | undefined;
          let verifiedLeadStatus: string | null | undefined;
          let aiText: GenQualityRunResult["aiText"] = "unavailable";
          let provider: ProviderTrace[] = [];
          try {
            ({ status, resp, elapsedMs, layer2, verifiedLeadStatus, aiText, provider } = await probeOne(tc));
          } catch (err) {
            console.error(
              `[genquality] ${tc.id} fetch失敗: ${err instanceof Error ? err.message : String(err)}`
            );
          }
          if (provider.some((call) => call.keyRejected)) {
            keyRejected = true;
            results.length = 0;
            break;
          }
          const score = scoreResponse(tc, resp);
          results.push({
            id: tc.id,
            category: tc.category,
            diagVerdict: tc.diagVerdict,
            question: tc.question,
            httpStatus: status,
            elapsedMs,
            citationLayer2Status: layer2,
            verifiedLeadStatus,
            aiText,
            firstSentencePass: tc.id.startsWith("AZ") && status === 200 ? spotlightLeadPass(tc, resp) : undefined,
            provider: TRACE ? provider : undefined,
            verdict: score.verdict,
            checks: score.checks,
            failures: score.failures,
            confidence: resp.confidence,
            confidenceScore: resp.confidenceScore,
            response: resp,
          });
          // 測定ハーネスとしての進捗ログ（1問あたり最大30秒程度かかる）
          console.log(`[genquality] ${tc.id} ${status === 200 ? score.verdict : `HTTP ${status}`} (${aiText})`);
          if (index < cases.length - 1) await sleep(INTERVAL_MS);
        }
      }

      // failureKinds 込みの集計は生応答から採点し直して得る（レポートには残さない中間値）
      const golden = results.filter((result) => !result.id.startsWith("AZ"));
      const byId = new Map(golden.map((result) => [result.id, result]));
      const rescored = GEN_QUALITY_CASES.flatMap((tc) => {
        const result = byId.get(tc.id);
        return result ? [scoreResponse(tc, result.response)] : [];
      });
      const generationObserved = results.some((result) => result.provider?.some((call) => call.status === 200));
      const originalIds = ORIGINAL ? new Set(
        (JSON.parse(readFileSync(ORIGINAL, "utf8")) as GenQualityReport).results.map((result) => result.id),
      ) : undefined;
      const originalCases = GEN_QUALITY_CASES.filter((tc) => originalIds?.has(tc.id));
      if (originalIds) expect(originalCases).toHaveLength(23);
      const goldenSummary = summarizeMeasurement(GEN_QUALITY_CASES, golden, rescored);

      const report: GenQualityReport = {
        generated_at: new Date().toISOString(),
        base_url: INPUT ? `rescore:${INPUT}` : BASE_URL,
        mode: INPUT ? "rescore" : "live",
        model: INPUT ? undefined : GEMINI_FLASH_MODEL,
        revision: process.env.EVAL_TARGET,
        timingEnvironment: TRACE && process.env.GITHUB_ACTIONS === "true" ? "github-actions-loopback" : undefined,
        status: TRACE ? keyRejected ? "gemini-key-rejected" : generationObserved ? "completed" : "generation-unobserved" : undefined,
        summary: TRACE ? goldenSummary : summarizeScores(GEN_QUALITY_CASES, rescored),
        measurement: originalIds ? {
          golden: goldenSummary,
          original: summarizeMeasurement(
            originalCases,
            golden.filter((result) => originalIds.has(result.id)),
            rescored,
          ),
        } : undefined,
        results: golden,
        spotlight: TRACE ? results.filter((result) => result.id.startsWith("AZ")) : undefined,
      };

      mkdirSync(dirname(OUT), { recursive: true });
      writeFileSync(OUT, JSON.stringify(report, null, 2) + "\n", "utf8");
      if (keyRejected) {
        console.log("Gemini evaluation skipped: the provider rejected the credential.");
        return;
      }

      const s = report.summary;
      console.log(
        `\n[genquality] 完全正答 ${s.correct}/${s.scorable} = ${(s.strictAccuracy * 100).toFixed(1)}% / ` +
          `概ね有用 ${s.correct + s.partial}/${s.scorable} = ${(s.usefulRate * 100).toFixed(1)}% / ` +
          `範囲外対応 ${s.outOfScope.handled}/${s.outOfScope.total} → ${OUT}`
      );

      // 測定ハーネスの成立条件のみをassert（正答率の閾値はscripts側で判定）
      if (!INPUT) {
        const httpFailures = results.filter((r) => r.httpStatus !== 200);
        expect(
          httpFailures.map((r) => `${r.id}:${r.httpStatus}`),
          "HTTP異常（0=fetch失敗）があった質問"
        ).toEqual([]);
        if (TRACE) expect(generationObserved, "Gemini の成功応答をトレースで観測").toBe(true);
      }
      expect(results).toHaveLength(cases.length);
    }
  );
});
