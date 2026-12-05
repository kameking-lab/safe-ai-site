import { GoogleGenAI } from "@google/genai";
import { inspectAiOutbound } from "@/lib/ai-outbound-safety";
import { withCircuitBreaker } from "@/lib/external/circuit-breaker";
import { GEMINI_FAST_THINKING_CONFIG, GEMINI_FLASH_MODEL } from "@/lib/gemini-model";
import { withProviderBudget, withUsage, type ProviderUsage } from "@/lib/mobile/usage";
import { externalGenerativeAiAllowed } from "@/lib/server/deployment-safety";
import { VOICE_FIX_MAX_CHARS, VOICE_FIX_SYSTEM_PROMPT, acceptCorrection } from "@/lib/voice/correct";

export const dynamic = "force-dynamic";
const MAX_OUTPUT_TOKENS = 1024;
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

async function handle(request: Request): Promise<Response> {
  const body = (await request.json().catch(() => null)) as { text?: unknown; consent?: unknown } | null;
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  if (!text || text.length > VOICE_FIX_MAX_CHARS) return json({ error: { code: "INVALID_REQUEST", message: "500字以内で入力してください。" } }, 400);
  const check = inspectAiOutbound({ purpose: "voice-fix", texts: [text], consent: body?.consent === true, maxChars: VOICE_FIX_MAX_CHARS, contextPolicy: "no-context" });
  if (!check.allowed) return json({ error: { code: check.reason === "consent_required" ? "CONSENT_REQUIRED" : "SAFETY_BLOCKED", message: check.message } }, check.status);
  const apiKey = process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY;
  if (!apiKey || !externalGenerativeAiAllowed()) return json({ error: { code: "AI_UNAVAILABLE", message: "いまは使えません。" } }, 503);
  const genAI = new GoogleGenAI({ apiKey, httpOptions: { timeout: 15_000 } });
  let usage: ProviderUsage | undefined;
  try {
    const raw = await withCircuitBreaker(
      "gemini",
      () =>
        withProviderBudget(
          async () => {
            const result = await genAI.models.generateContent({
              model: GEMINI_FLASH_MODEL,
              contents: text,
              config: { systemInstruction: VOICE_FIX_SYSTEM_PROMPT, thinkingConfig: GEMINI_FAST_THINKING_CONFIG, maxOutputTokens: MAX_OUTPUT_TOKENS },
            });
            usage = result.usageMetadata;
            // 途中で切れた答えは使わない（話した内容の後ろが消えるため）。
            const finish = result.candidates?.[0]?.finishReason;
            return finish && finish !== "STOP" ? "" : (result.text ?? "");
          },
          { model: GEMINI_FLASH_MODEL, inputBytes: Buffer.byteLength(VOICE_FIX_SYSTEM_PROMPT + text, "utf8"), maxOutputTokens: MAX_OUTPUT_TOKENS },
          () => usage,
          { required: true },
        ),
      undefined,
      (error) => !(error instanceof Error && (error.message.startsWith("AI_BUDGET_") || error.message === "OPERATION_RELEASED")),
    );
    const corrected = acceptCorrection(text, raw);
    // 外れた答えは元の文のまま返す（数えない）。
    return corrected ? json({ text: corrected }) : json({ text: "", original: text });
  } catch (error) {
    const code = error instanceof Error && error.message.startsWith("AI_BUDGET") ? error.message : "AI_UNAVAILABLE";
    return json({ error: { code, message: "いまは使えません。" } }, 503);
  }
}

export function POST(request: Request) {
  return withUsage(request, "voice_fix", handle);
}
