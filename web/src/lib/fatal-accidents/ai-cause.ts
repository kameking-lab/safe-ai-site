/**
 * 死亡事故の事例から、AIに「原因」1つと「対策」3つを考えさせるための指示と、返り値の検査。
 * 検査を通った答えだけを保存して使い回す（同じ事例なら誰が開いても同じ答え）。
 */

/** 無料の人も保存済みの答えを見られる見本の事例（NETIS資料・使い方と同じ塗装工事の事例）。 */
export const AI_CAUSE_SAMPLE_CASE_ID = "2023-D-000024";

export const AI_CAUSE_LIMITS = { cause: 60, measure: 40 } as const;

export type FatalCaseFields = {
  id: string;
  description: string;
  industry?: string | null;
  type?: string | null;
  cause?: string | null;
};

export type AiCauseAnalysis = { cause: string; measures: [string, string, string] };

export const AI_CAUSE_SYSTEM_PROMPT = [
  "あなたは建設業と製造業の労働安全の専門家です。",
  "厚生労働省が公表した死亡災害の事例を読み、同じ事故を防ぐために、事故が起きた主な原因を1つと、現場で実行できる対策を3つ、日本語で答えます。",
  "決まり：",
  `- 原因は${AI_CAUSE_LIMITS.cause}字以内、対策は1つ${AI_CAUSE_LIMITS.measure}字以内。体言止めか「〜する」で短く。`,
  "- 事例の文に書かれていない人数・高さ・時間・会社名・地名などの数字や固有名詞を作らない。",
  "- 法令の条文番号や法令名は書かない。",
  "- 対策は、設備で防ぐもの、作業の手順や管理で防ぐもの、保護具の順に考え、別々の内容にする。",
  "- 前置き・まとめ・断り書きは書かない。",
].join("\n");

export function buildAiCausePrompt(record: FatalCaseFields): string {
  const lines = [
    `業種：${record.industry ?? "不明"}`,
    `事故の型：${record.type ?? "不明"}`,
    `起因物：${record.cause ?? "不明"}`,
    `発生状況：${record.description}`,
  ];
  return `${lines.join("\n")}\n\nこの事例の原因と対策3つを、指定のJSONで答えてください。`;
}

/** Gemini の responseSchema（OpenAPI 形式のサブセット）。 */
export const AI_CAUSE_RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    cause: { type: "string" },
    measures: { type: "array", items: { type: "string" }, minItems: 3, maxItems: 3 },
  },
  required: ["cause", "measures"],
} as const;

const ARTICLE = /第[0-9０-９一二三四五六七八九十百千]+条/u;
const LAW_NAME = /(法|規則|令|告示|通達)(第|の|に基づ)/u;
const DIGITS = /[0-9０-９]+(?:[.．][0-9０-９]+)?/gu;
const toHalf = (s: string) => s.replace(/[０-９．]/gu, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
const clean = (s: unknown) => (typeof s === "string" ? s.replace(/\s+/gu, " ").trim() : "");

/** 事例の文に無い数字を答えが使っていないか。 */
function numbersAreFromRecord(text: string, record: FatalCaseFields): boolean {
  const source = toHalf(`${record.description} ${record.industry ?? ""} ${record.type ?? ""} ${record.cause ?? ""}`);
  return (toHalf(text).match(DIGITS) ?? []).every((n) => source.includes(n));
}

function acceptable(text: string, limit: number, record: FatalCaseFields): boolean {
  return (
    text.length >= 4 &&
    [...text].length <= limit &&
    !ARTICLE.test(text) &&
    !LAW_NAME.test(text) &&
    numbersAreFromRecord(text, record)
  );
}

/** AIの返り値（JSON）を検査する。1つでも決まりに合わなければ null（保存しない）。 */
export function validateAiCause(value: unknown, record: FatalCaseFields): AiCauseAnalysis | null {
  if (!value || typeof value !== "object") return null;
  const v = value as { cause?: unknown; measures?: unknown };
  const cause = clean(v.cause);
  if (!acceptable(cause, AI_CAUSE_LIMITS.cause, record)) return null;
  if (!Array.isArray(v.measures) || v.measures.length !== 3) return null;
  const measures = v.measures.map(clean);
  if (!measures.every((m) => acceptable(m, AI_CAUSE_LIMITS.measure, record))) return null;
  if (new Set(measures).size !== 3) return null;
  return { cause, measures: [measures[0]!, measures[1]!, measures[2]!] };
}
