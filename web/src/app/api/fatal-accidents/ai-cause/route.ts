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
import { withProviderBudget, type ProviderUsage } from "@/lib/mobile/usage";
import { prisma } from "@/lib/prisma";
import { getVerifiedFatalRecord } from "@/lib/seo/fatal-records";
import { externalGenerativeAiAllowed } from "@/lib/server/deployment-safety";

export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

const CASE_ID = /^\d{4}-D-\d{6}$/u;
const MAX_OUTPUT_TOKENS = 512;

async function isPro(): Promise<{ signedIn: boolean; pro: boolean }> {
  const userId = await webMemberId().catch(() => null);
  if (!userId) return { signedIn: false, pro: false };
  try {
    return { signedIn: true, pro: (await getEntitlement(userId)).plan === "pro" };
  } catch {
    return { signedIn: true, pro: false };
  }
}

async function readSaved(caseId: string): Promise<AiCauseAnalysis | null> {
  const row = await prisma?.fatalCaseAiAnalysis.findUnique({ where: { caseId } }).catch(() => null);
  if (!row || !Array.isArray(row.measures) || row.measures.length !== 3) return null;
  return { cause: row.cause, measures: row.measures as [string, string, string] };
}

function caseFrom(id: string | null) {
  if (!id || !CASE_ID.test(id)) return null;
  const record = getVerifiedFatalRecord(id);
  return record?.description?.trim() ? record : null;
}

/** 保存済みの答えを返す。見本の事例は誰でも、それ以外は Pro だけ。 */
export async function GET(request: Request) {
  const record = caseFrom(new URL(request.url).searchParams.get("id"));
  if (!record) return json({ error: { code: "NOT_FOUND", message: "この事例では使えません。" } }, 404);
  const { signedIn, pro } = await isPro();
  if (record.id !== AI_CAUSE_SAMPLE_CASE_ID && !pro) return json({ state: "locked", signedIn });
  const saved = await readSaved(record.id);
  return json(saved ? { state: "ready", analysis: saved } : { state: "empty", canGenerate: pro });
}

/** Pro が押したとき、まだ保存が無ければ AI に考えさせ、検査を通ったものだけ保存する。 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { id?: unknown } | null;
  const record = caseFrom(typeof body?.id === "string" ? body.id : null);
  if (!record) return json({ error: { code: "NOT_FOUND", message: "この事例では使えません。" } }, 404);
  const { signedIn, pro } = await isPro();
  if (!signedIn) return json({ error: { code: "UNAUTHORIZED", message: "ログインしてください。" } }, 401);
  if (!pro) return json({ error: { code: "PRO_REQUIRED", message: "Proで使えます。" } }, 403);
  const saved = await readSaved(record.id);
  if (saved) return json({ state: "ready", analysis: saved });

  const apiKey = process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY;
  if (!apiKey || !externalGenerativeAiAllowed() || !prisma) {
    return json({ error: { code: "AI_UNAVAILABLE", message: "いまは使えません。時間をおいてお試しください。" } }, 503);
  }
  const fields = { id: record.id, description: record.description, industry: record.industry, type: record.type, cause: record.cause };
  const prompt = buildAiCausePrompt(fields);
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
        { failureThreshold: 4, cooldownMs: 60_000 },
      );
      analysis = validateAiCause(JSON.parse(text || "null"), fields);
    }
  } catch (error) {
    const code = error instanceof Error && error.message.startsWith("AI_BUDGET") ? error.message : "AI_UNAVAILABLE";
    return json({ error: { code, message: "いまは使えません。時間をおいてお試しください。" } }, 503);
  }
  if (!analysis) return json({ error: { code: "AI_REJECTED", message: "うまく考えられませんでした。時間をおいてお試しください。" } }, 502);

  await prisma.fatalCaseAiAnalysis
    .upsert({
      where: { caseId: record.id },
      create: { caseId: record.id, cause: analysis.cause, measures: analysis.measures, model: GEMINI_FLASH_MODEL },
      update: {},
    })
    .catch(() => null);
  return json({ state: "ready", analysis });
}
