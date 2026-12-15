import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import { createHash } from "node:crypto";
import { GoogleGenAI } from "@google/genai";
import { inspectAiOutbound } from "@/lib/ai-outbound-safety";
import { withCircuitBreaker } from "@/lib/external/circuit-breaker";
import { GEMINI_FLASH_MODEL } from "@/lib/gemini-model";
import { parsePhotoAnalysis, PHOTO_BYTES } from "@/lib/ky/photo-ky";
import {
  buildPhotoKyPrompt,
  PHOTO_KY_MAX_OUTPUT_TOKENS as maxOutputTokens,
  PHOTO_KY_SCHEMA as schema,
  PHOTO_KY_THINKING_CONFIG,
} from "@/lib/ky/photo-prompt";
import { failure, isNativeGuestRequest, json, member } from "@/lib/mobile/http";
import {
  rebuildRequest,
  withProviderBudget,
  withUsage,
  type ProviderUsage,
} from "@/lib/mobile/usage";
import { proFeatureAiAllowed } from "@/lib/server/deployment-safety";
import { cleanJpeg, photoJson } from "@/lib/server/photo-ky-input";

const unavailable = () => json({ error: { message: "いまは使えません" } }, 503);

export async function POST(request: Request) {
  try {
    // Guests still pass the input checks, visitor quota and provider budget below.
    const guestAllowed = PUBLIC_COMMERCE_PAUSED && !request.headers.has("authorization") &&
      (isNativeGuestRequest(request) || request.headers.get("origin") === new URL(request.url).origin);
    if (!guestAllowed) await member(request);
  } catch (error) {
    return failure(error);
  }
  let raw: unknown;
  try {
    raw = await photoJson(request, 4 * Math.ceil(PHOTO_BYTES / 3) + 4096);
  } catch (error) {
    return json(
      { error: { message: "写真の形式・サイズを確認してください。" } },
      error instanceof RangeError ? 413 : 400,
    );
  }
  if (!raw || typeof raw !== "object")
    return json({ error: { message: "入力を確認してください。" } }, 400);
  const {
    image,
    work = "",
    weather = "",
    consent,
  } = raw as Record<string, unknown>;
  if (
    typeof work !== "string" ||
    [...work].length > 500 ||
    typeof weather !== "string" ||
    [...weather].length > 100
  )
    return json(
      { error: { message: "作業・天気の入力を確認してください。" } },
      400,
    );
  const hasPhoto = image !== undefined && image !== null && image !== "";
  if (!hasPhoto && !work.trim())
    return json({ error: { message: "写真か文章を入力してください。" } }, 400);
  const gate = inspectAiOutbound({
    purpose: "ky-photo",
    texts: [work, weather],
    hasUninspectableBinary: hasPhoto,
    consent: !hasPhoto || consent === true,
    contextPolicy: "no-context",
  });
  if (!gate.allowed)
    return json(
      { error: { code: gate.reason, message: gate.message } },
      gate.status,
    );
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!proFeatureAiAllowed() || !apiKey) return unavailable();
  let jpeg: Buffer | undefined;
  try {
    if (hasPhoto) jpeg = await cleanJpeg(image);
  } catch {
    return json(
      { error: { message: "長辺1280px・1.5MB以内のJPEGを選んでください。" } },
      400,
    );
  }
  // Keep only a digest in the usage request (including the text for idempotency).
  const digest = createHash("sha256")
    .update(jpeg ?? "")
    .update(JSON.stringify([work, weather]))
    .digest("hex");
  return withUsage(rebuildRequest(request, digest), "ky_photo", async () => {
    const prompt = buildPhotoKyPrompt(gate.normalizedText);
    let usage: ProviderUsage | undefined;
    try {
      const result = await withCircuitBreaker(
        "gemini",
        () =>
          withProviderBudget(
            async () => {
              const ai = new GoogleGenAI({
                apiKey,
                httpOptions: { timeout: 45000 },
              });
              const reply = await ai.models.generateContent({
                model: GEMINI_FLASH_MODEL,
                contents: [
                  {
                    role: "user",
                    parts: [
                      { text: prompt },
                      ...(jpeg
                        ? [
                            {
                              inlineData: {
                                mimeType: "image/jpeg",
                                data: jpeg.toString("base64"),
                              },
                            },
                          ]
                        : []),
                    ],
                  },
                ],
                config: {
                  responseSchema: schema,
                  responseMimeType: "application/json",
                  thinkingConfig: PHOTO_KY_THINKING_CONFIG,
                  maxOutputTokens,
                  abortSignal: request.signal,
                },
              });
              usage = reply.usageMetadata;
              return reply.text;
            },
            {
              model: GEMINI_FLASH_MODEL,
              inputBytes: Buffer.byteLength(prompt + JSON.stringify(schema)),
              imageTokens: jpeg ? 1100 : undefined,
              maxOutputTokens,
            },
            () => usage,
            { required: true },
          ),
        undefined,
        (error) =>
          !(
            error instanceof Error &&
            (error.message.startsWith("AI_BUDGET_") ||
              error.message === "OPERATION_RELEASED")
          ),
      );
      let analysis;
      try {
        analysis = parsePhotoAnalysis(JSON.parse(result ?? "null"));
      } catch {
        analysis = null;
      }
      return analysis
        ? json(analysis)
        : json(
            {
              error: {
                message:
                  "候補がそろいませんでした。写真や文章を見直してください。",
              },
            },
            422,
          );
    } catch {
      return unavailable();
    }
  });
}
