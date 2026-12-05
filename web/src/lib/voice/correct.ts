/** 音声認識の文字を、AIで整える（Pro）。言っていない内容は足させない。 */
export const VOICE_FIX_MAX_CHARS = 500;

export const VOICE_FIX_SYSTEM_PROMPT = [
  "音声認識で入力された日本語を整えます。現場の安全衛生・建設・製造の言葉が多く出ます。",
  "決まり：",
  "- 句読点を付け、同音の誤りや聞き間違いを直す（例：「足場の手すり」「玉掛け」「有機溶剤」「KY」）。",
  "- 言っていない内容・説明・前置きを足さない。意味を変えない。話し言葉の言い直しや「えー」などは消してよい。",
  "- 改行せず、整えた文だけを返す。",
].join("\n");

const DIGIT: Record<string, number> = { 〇: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
const UNIT: Record<string, number> = { 十: 10, 百: 100, 千: 1000 };
/** 「三人一組」「二十」「三百五十」のような漢数字を算用数字に（比べるためだけに使う）。 */
function kanjiToDigits(s: string) {
  return s.replace(/[〇一二三四五六七八九十百千]+/gu, (run) => {
    // 位の無い並び（二〇二六）は1字ずつ。
    if (!/[十百千]/u.test(run)) return [...run].map((c) => DIGIT[c]).join("");
    let total = 0;
    let digit = 0;
    for (const c of run) {
      if (c in UNIT) {
        total += (digit || 1) * UNIT[c]!;
        digit = 0;
      } else digit = digit * 10 + DIGIT[c]!;
    }
    return String(total + digit);
  });
}
/** 比べるための数字の並び。全角・漢数字は算用数字に直す（「三階」→「3階」の直しは同じ数とみなす）。 */
const digits = (s: string) =>
  (kanjiToDigits(s.replace(/[０-９]/gu, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))).match(/\d+/gu) ?? []).join(",");
/** 言いよどみ（「えーと」「あのー」など）。消してよいので、削りすぎの判定では数えない。 */
const FILLERS = /(?:え[ーっ]+と?|ええと|あの[ーぉ]+|その[ーぉ]+|う[ーう]+ん|ん[ーっ]+|まあ)/gu;

/** 整えた文が、元の文から大きく外れていないか（足しすぎ・削りすぎ）。外れていれば null。 */
export function acceptCorrection(original: string, corrected: unknown): string | null {
  if (typeof corrected !== "string") return null;
  // 句読点のあとの空白・改行は詰める（日本語の文の間に空白を残さない）。
  const text = corrected.replace(/([。、！？])\s+/gu, "$1").replace(/\s+/gu, " ").trim();
  const base = original.replace(/\s+/gu, "").length;
  const spoken = original.replace(FILLERS, "").replace(/\s+/gu, "").length;
  const out = text.replace(/\s+/gu, "").length;
  if (!text || base === 0) return null;
  if (out > base * 1.3 + 6 || out < spoken * 0.6) return null;
  // 数字は変えさせない（2m→12m のような書き換えを防ぐ）。
  if (digits(original) !== digits(text)) return null;
  return text;
}
