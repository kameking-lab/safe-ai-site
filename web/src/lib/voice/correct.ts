/** 音声認識の文字を、AIで整える（Pro）。言っていない内容は足させない。 */
export const VOICE_FIX_MAX_CHARS = 500;

export const VOICE_FIX_SYSTEM_PROMPT = [
  "音声認識で入力された日本語を整えます。現場の安全衛生・建設・製造の言葉が多く出ます。",
  "決まり：",
  "- 句読点を付け、同音の誤りや聞き間違いを直す（例：「足場の手摺」「玉掛け」「有機溶剤」「KY」）。",
  "- 言っていない内容・説明・前置きを足さない。意味を変えない。話し言葉の言い直しや「えー」などは消してよい。",
  "- 整えた文だけを返す。",
].join("\n");

/** 整えた文が、元の文から大きく外れていないか（足しすぎ・削りすぎ）。外れていれば null。 */
export function acceptCorrection(original: string, corrected: unknown): string | null {
  if (typeof corrected !== "string") return null;
  const text = corrected.replace(/\s+/gu, " ").trim();
  const base = original.replace(/\s+/gu, "").length;
  const out = text.replace(/\s+/gu, "").length;
  if (!text || base === 0) return null;
  if (out > base * 1.3 + 6 || out < base * 0.6) return null;
  // 数字は変えさせない（2m→12m のような書き換えを防ぐ）。
  const digits = (s: string) => (s.replace(/[０-９]/gu, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).match(/\d+/gu) ?? []).join(",");
  if (digits(original) !== digits(text)) return null;
  return text;
}
