// Loaded only into the Actions loopback server. Record the evidence actually
// submitted to Gemini without recording headers, credentials, or error bodies.
import { appendFileSync } from "node:fs";

const providerFetch = globalThis.fetch;
const tracePath = process.env.CHATBOT_EVAL_TRACE;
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
  if (url.hostname !== "generativelanguage.googleapis.com" || !url.pathname.endsWith(":generateContent")) {
    return providerFetch(input, init);
  }

  const model = url.pathname.match(/\/models\/([a-z0-9.-]+):generateContent$/u)?.[1];
  let evidence = null;
  try {
    const requestBody = init?.body ?? (input instanceof Request ? await input.clone().text() : null);
    evidence = extractEvidence(JSON.parse(requestBody).contents);
    const key = process.env.GEMINI_API_KEY;
    if (key && evidence?.includes(key)) evidence = null;
  } catch {
    // Keep HTTP status even when the SDK body format changes.
  }
  let status = 0;
  let keyRejected = false;
  try {
    const response = await providerFetch(input, init);
    status = response.status;
    if (status === 400 || status === 401 || status === 403) {
      const body = await response.clone().json().catch(() => null);
      const details = body?.error?.details;
      keyRejected = status === 401 || status === 403 ||
        (Array.isArray(details) && details.some((detail) => keyFailureReasons.has(detail?.reason)));
    }
    return response;
  } finally {
    appendFileSync(tracePath, JSON.stringify({ model, evidence, status, keyRejected }) + "\n", { mode: 0o600 });
  }
};
