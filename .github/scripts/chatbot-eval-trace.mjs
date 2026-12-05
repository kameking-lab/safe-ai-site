// Loaded only into the evaluation loopback server. Record the evidence actually
// submitted to Gemini without recording headers, credentials, or error bodies.
import { appendFileSync } from "node:fs";

const providerFetch = globalThis.fetch;
const tracePath = process.env.CHATBOT_EVAL_TRACE;
const evaluationModel = process.env.CHATBOT_EVAL_MODEL;
const mock = process.env.CHATBOT_EVAL_MOCK === "1";
const flashModel = "gemini-3.8-flash";
const hydrogenModel = "gemini-4-hydrogen";
if (!tracePath || (evaluationModel && ![flashModel, hydrogenModel].includes(evaluationModel))) {
  throw new Error("Invalid chatbot evaluation configuration");
}
const keyFailureReasons = new Set([
  "API_KEY_INVALID",
  "API_KEY_EXPIRED",
  "API_KEY_SERVICE_BLOCKED",
  "API_KEY_HTTP_REFERRER_BLOCKED",
  "API_KEY_IP_ADDRESS_BLOCKED",
  "API_KEY_BLOCKED",
]);

function extractEvidence(contents) {
  const parts = typeof contents === "string"
    ? [contents]
    : contents?.flatMap((content) => content.parts?.map((part) => part.text) ?? []);
  const prompt = parts?.find((text) => typeof text === "string" && text.includes("【参照法令条文】"));
  return prompt?.match(/【参照法令条文】\n([\s\S]*?)\n\n【質問】/u)?.[1] ?? null;
}

globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : String(input), "http://127.0.0.1");
  const model = url.pathname.match(/^\/v1(?:beta)?\/models\/([a-z0-9.-]+):generateContent$/u)?.[1];
  if (url.origin !== "https://generativelanguage.googleapis.com" || !model) {
    if (mock && url.hostname !== "127.0.0.1") throw new Error("Mock evaluation only allows loopback fetches");
    return providerFetch(input, init);
  }

  const rawRequest = init?.body ?? (input instanceof Request ? await input.clone().text() : null);
  const requestBody = JSON.parse(rawRequest);
  let evidence = extractEvidence(requestBody?.contents);
  const key = process.env.GEMINI_API_KEY;
  if (key && evidence?.includes(key)) evidence = null;
  let targetInput = input;
  let targetInit = init;
  if (evaluationModel && (model !== flashModel || !requestBody?.generationConfig)) {
    throw new Error("Unexpected Gemini request from the evaluated route");
  }
  if (evaluationModel === hydrogenModel) {
    url.pathname = url.pathname.replace(`/models/${flashModel}:`, `/models/${hydrogenModel}:`);
    const config = requestBody.generationConfig;
    config.thinkingConfig = { ...config.thinkingConfig, thinkingLevel: "LOW" };
    config.maxOutputTokens = 4096;
    targetInput = input instanceof Request ? new Request(url, input) : url;
    targetInit = { ...init, body: JSON.stringify(requestBody) };
  }
  let status = 0;
  let keyRejected = false;
  let finishReason = null;
  let usage = null;
  try {
    const response = mock ? Response.json({
      candidates: [{ content: { role: "model", parts: [{ text: "模擬応答です。" }] }, finishReason: "STOP" }],
      usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 20, thoughtsTokenCount: 10, totalTokenCount: 130 },
    }) : await providerFetch(targetInput, { ...targetInit, redirect: "error" });
    status = response.status;
    const rawBody = await response.clone().text();
    let body;
    if (response.ok || [400, 401, 403].includes(status)) {
      try { body = JSON.parse(rawBody); } catch { body = null; }
      const details = body?.error?.details;
      keyRejected = status === 401 || status === 403 ||
        (Array.isArray(details) && details.some((detail) => keyFailureReasons.has(detail?.reason)));
      if (response.ok) {
        finishReason = body?.candidates?.[0]?.finishReason ?? null;
        if (body?.usageMetadata) {
          const { promptTokenCount, cachedContentTokenCount, candidatesTokenCount, thoughtsTokenCount, totalTokenCount } = body.usageMetadata;
          usage = { promptTokenCount, cachedContentTokenCount, candidatesTokenCount, thoughtsTokenCount, totalTokenCount };
        }
      }
    }
    if (key && (rawBody.includes(key) || JSON.stringify(body ?? null).includes(key))) {
      finishReason = null;
      usage = null;
      if (response.ok) status = 502;
      return Response.json({ error: { message: "Evaluation response withheld" } }, { status });
    }
    return response;
  } finally {
    appendFileSync(tracePath, JSON.stringify({
      model: evaluationModel ?? model,
      applicationModel: model,
      maxOutputTokens: requestBody?.generationConfig?.maxOutputTokens ?? null,
      thinkingLevel: requestBody?.generationConfig?.thinkingConfig?.thinkingLevel ?? null,
      evidence, status, keyRejected, finishReason, usage,
    }) + "\n", { mode: 0o600 });
  }
};
