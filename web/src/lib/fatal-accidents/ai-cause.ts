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
  "- 事例の文に書かれていない行動や不備（保護具を使わなかった、荷が重すぎた等）を事実として書かない。推測は「〜とみられる」と書く。",
  "- 法令の条文番号や法令名は書かない。",
  "- 対策は、1つ目は設備で防ぐもの、2つ目は作業の手順や管理で防ぐもの、3つ目は保護具・教育・健康管理のうちこの事故に効くものにし、別々の内容にする。",
  "- 重い物の落下・機械の転倒・はさまれに保護帽を挙げるような、効かない対策は書かない。",
  "- 「安全帯」ではなく「墜落制止用器具」と書く。",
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
// 法令名そのもの（「作業方法の」「工法の」のような普通の言葉は落とさない）。
const LAW_NAME = /(労働安全衛生|安衛|労基|労働基準|クレーン等安全|有機溶剤中毒予防|特定化学物質障害予防|酸素欠乏症等防止|粉じん障害防止|石綿障害予防|ゴンドラ安全|ボイラー及び圧力容器安全|電離放射線障害防止|鉛中毒予防|四アルキル鉛中毒予防|事務所衛生基準|建設業|道路交通)(法|規則|則|令)|(告示|通達)(第|に基づ)/u;
const DIGITS = /[0-9]+(?:\.[0-9]+)?/gu;
const KANJI_DIGIT: Record<string, number> = { 〇: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
const toHalf = (s: string) => s.replace(/[０-９．]/gu, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
/**
 * 「三人」「十メートル」のような漢数字（量を表すもの）を数字に直す。「一人で」「一部」など1は言い回しにも使われるので対象外。
 * 「十分な」「不十分」も「十分（じゅっぷん）」ではないので対象外（「十分間」だけ10分として数える）。
 */
const kanjiNumbers = (s: string) =>
  s.replace(/([一二三四五六七八九]?)(十)?([一二三四五六七八九〇]?)(?=(人|名|台|本|m|メートル|センチ|cm|kg|トン|t|階|段|回|分|時間|日|か月|ヶ月|年))/gu, (all: string, a: string, ten: string, b: string, unit: string, offset: number, whole: string) => {
    if (!all) return all;
    if (all === "十" && unit === "分" && whole[offset + 2] !== "間") return all;
    const value = (ten ? (a ? KANJI_DIGIT[a]! : 1) * 10 : 0) + (b ? KANJI_DIGIT[b]! : ten ? 0 : a ? KANJI_DIGIT[a]! : 0);
    return value <= 1 && !ten ? all : String(value);
  });
const numbersIn = (s: string) => new Set(kanjiNumbers(toHalf(s)).match(DIGITS) ?? []);
const clean = (s: unknown) => (typeof s === "string" ? s.replace(/\s+/gu, " ").trim() : "");

/** 事例の文に無い数字を答えが使っていないか。 */
function numbersAreFromRecord(text: string, record: FatalCaseFields): boolean {
  // 数字は「丸ごと」比べる（本文の「12」があっても「2m」は通さない）。
  const source = numbersIn(`${record.description} ${record.industry ?? ""} ${record.type ?? ""} ${record.cause ?? ""}`);
  return [...numbersIn(text)].every((n) => source.has(n));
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
