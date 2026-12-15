import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import { GoogleGenAI } from "@google/genai";
import { GEMINI_FAST_THINKING_CONFIG, GEMINI_FLASH_MODEL } from "@/lib/gemini-model";
import { withCircuitBreaker } from "@/lib/external/circuit-breaker";
import {
  AI_CAUSE_RESPONSE_SCHEMA,
  AI_CAUSE_SAMPLE_CASE_ID,
  AI_CAUSE_SYSTEM_PROMPT,
  buildAiCausePrompt,
  validateAiCause,
  type AiCauseAnalysis,
} from "@/lib/fatal-accidents/ai-cause";
import { getEntitlement } from "@/lib/mobile/billing-service";
import { webMemberId } from "@/lib/mobile/http";
import { withProviderBudget, withUsage, type ProviderUsage } from "@/lib/mobile/usage";
import { getVerifiedFatalRecord } from "@/lib/seo/fatal-records";
import { proFeatureAiAllowed } from "@/lib/server/deployment-safety";
import { getServiceSupabase } from "@/lib/supabase/server";
import { inspectAiOutbound } from "@/lib/ai-outbound-safety";

export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

const CASE_ID = /^\d{4}-D-\d{6}$/u;
const MAX_OUTPUT_TOKENS = 512;

async function analysisAccess(): Promise<{ signedIn: boolean; pro: boolean }> {
  const userId = await webMemberId().catch(() => null);
  if (PUBLIC_COMMERCE_PAUSED) return { signedIn: !!userId, pro: true };
  if (!userId) return { signedIn: false, pro: false };
  try {
    return { signedIn: true, pro: (await getEntitlement(userId)).plan === "pro" };
  } catch {
    return { signedIn: true, pro: false };
  }
}

const TABLE = "fatal_case_ai_analysis";

async function readSaved(caseId: string): Promise<AiCauseAnalysis | null> {
  const db = getServiceSupabase();
  if (!db) return null;
  const { data } = await db.from(TABLE).select("cause, measures").eq("case_id", caseId).maybeSingle();
  const row = data as { cause?: string; measures?: unknown } | null;
  if (!row?.cause || !Array.isArray(row.measures) || row.measures.length !== 3) return null;
  return { cause: row.cause, measures: row.measures as [string, string, string] };
}

function caseFrom(id: string | null) {
  if (!id || !CASE_ID.test(id)) return null;
  const record = getVerifiedFatalRecord(id);
  return record?.description?.trim() ? record : null;
}

/** 保存済みの答えを返す。販売中は見本以外に契約が必要。 */
export async function GET(request: Request) {
  const record = caseFrom(new URL(request.url).searchParams.get("id"));
  if (!record) return json({ error: { code: "NOT_FOUND", message: "この事例では使えません。" } }, 404);
  const { signedIn, pro } = await analysisAccess();
  if (record.id !== AI_CAUSE_SAMPLE_CASE_ID && !pro) return json({ state: "locked", signedIn });
  const saved = await readSaved(record.id);
  return json(saved ? { state: "ready", analysis: saved } : { state: "empty", canGenerate: pro });
}

/** ボタンを押したとき、まだ保存が無ければ AI に考えさせ、検査を通ったものだけ保存する。 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { id?: unknown } | null;
  const record = caseFrom(typeof body?.id === "string" ? body.id : null);
  if (!record) return json({ error: { code: "NOT_FOUND", message: "この事例では使えません。" } }, 404);
  const { signedIn, pro } = await analysisAccess();
  if (!PUBLIC_COMMERCE_PAUSED && !signedIn) return json({ error: { code: "UNAUTHORIZED", message: "ログインしてください。" } }, 401);
  if (!pro) return json({ error: { code: "PRO_REQUIRED", message: "Proで使えます。" } }, 403);
  const saved = await readSaved(record.id);
  if (saved) return json({ state: "ready", analysis: saved });

  // 新しく考えさせるときだけ、法令AIの1日の回数（Pro 50回）に数える。保存済みの答えは数えない。
  // アプリ用の認証ヘッダーは外し、このブラウザの会員または匿名の利用として数える。
  const headers = Array.from(request.headers.entries()).filter(([name]) => !["content-length", "authorization", "x-anzen-native"].includes(name.toLowerCase()));
  const counted = new Request(request.url, { method: "POST", headers, body: JSON.stringify({ id: record.id }) });
  return withUsage(counted, "law_chat", async () => generate(record));
}

async function generate(record: NonNullable<ReturnType<typeof caseFrom>>): Promise<Response> {
  const apiKey = process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY;
  const db = getServiceSupabase();
  if (!apiKey || !proFeatureAiAllowed() || !db) {
    return json({ error: { code: "AI_UNAVAILABLE", message: "いまは使えません。時間をおいてお試しください。" } }, 503);
  }
  const fields = { id: record.id, description: record.description, industry: record.industry, type: record.type, cause: record.cause };
  const prompt = buildAiCausePrompt(fields);
  // 送るのは厚労省が公表した事例の本文（サーバーの収録データ）だけで、利用者の入力は1文字も送らない。
  // 本文には死因などの記述があるため、個人情報の検査の対象は利用者の文字（ここでは無し）に限る。
  const outbound = inspectAiOutbound({ purpose: "fatal-case-ai", texts: [], consent: true, maxChars: 6000, contextPolicy: "approved-server-corpus" });
  if (!outbound.allowed) return json({ error: { code: "SAFETY_BLOCKED", message: outbound.message } }, outbound.status);
  const genAI = new GoogleGenAI({ apiKey, httpOptions: { timeout: 30_000 } });

  // 検査に通らなければ1回だけ作り直す。2回とも通らなければ保存せずに返す。
  let analysis: AiCauseAnalysis | null = null;
  try {
    for (let attempt = 0; attempt < 2 && !analysis; attempt++) {
      let usage: ProviderUsage | undefined;
      const text = await withCircuitBreaker(
        "gemini",
        () =>
          withProviderBudget(
            async () => {
              const result = await genAI.models.generateContent({
                model: GEMINI_FLASH_MODEL,
                contents: prompt,
                config: {
                  systemInstruction: AI_CAUSE_SYSTEM_PROMPT,
                  thinkingConfig: GEMINI_FAST_THINKING_CONFIG,
                  maxOutputTokens: MAX_OUTPUT_TOKENS,
                  responseMimeType: "application/json",
                  responseSchema: AI_CAUSE_RESPONSE_SCHEMA,
                },
              });
              usage = result.usageMetadata;
              return result.text ?? "";
            },
            {
              model: GEMINI_FLASH_MODEL,
              inputBytes: Buffer.byteLength(AI_CAUSE_SYSTEM_PROMPT + prompt, "utf8"),
              maxOutputTokens: MAX_OUTPUT_TOKENS,
            },
            () => usage,
            { required: true },
          ),
        undefined,
        // 予算の停止などは Gemini の故障として数えない（共有の遮断で法令AIまで止めない）。
        (error) => !(error instanceof Error && (error.message.startsWith("AI_BUDGET_") || error.message === "OPERATION_RELEASED")),
      );
      let parsed: unknown = null;
      try {
        parsed = JSON.parse(text || "null");
      } catch {
        parsed = null; // 形の崩れた答えも「1回目の失敗」として作り直す
      }
      analysis = validateAiCause(parsed, fields);
    }
  } catch (error) {
    const code = error instanceof Error && error.message.startsWith("AI_BUDGET") ? error.message : "AI_UNAVAILABLE";
    return json({ error: { code, message: "いまは使えません。時間をおいてお試しください。" } }, 503);
  }
  if (!analysis) return json({ error: { code: "AI_REJECTED", message: "うまく考えられませんでした。時間をおいてお試しください。" } }, 502);

  // 先に保存した人がいればそちらを残す（同じ事例で答えを変えない）。
  await db.from(TABLE).upsert({ case_id: record.id, cause: analysis.cause, measures: analysis.measures, model: GEMINI_FLASH_MODEL }, { onConflict: "case_id", ignoreDuplicates: true });
  // 同時に作った人がいても、保存されたほうの答えを返す（同じ事例で答えを変えない）。
  analysis = (await readSaved(record.id)) ?? analysis;
  // answer は回数の台帳が「答えが返った」と数えるための欄。
  return json({ state: "ready", analysis, answer: analysis.cause });
}
