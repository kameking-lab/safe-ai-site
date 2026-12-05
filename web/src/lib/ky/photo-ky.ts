import type { KyLikertScale } from "./accident-similar";

/** ai: AI（見本）の候補のまま / edited: 人が直した / added: 人が足した */
export type PhotoOrigin = "ai" | "edited" | "added";
export const originMark: Record<PhotoOrigin, string> = {
  ai: "AI",
  edited: "修正",
  added: "追加",
};
/** 記録と用紙に付ける小さな印。印の無い古い記録には何も付けない。 */
export function markOf(h: PhotoHazard, sample = false) {
  if (!h.origin) return "";
  return h.origin === "ai" && sample ? "見本" : originMark[h.origin];
}
export type PhotoHazard = {
  hazard: string;
  likelihood: KyLikertScale;
  severity: KyLikertScale;
  measure: string;
  residualLikelihood: KyLikertScale;
  residualSeverity: KyLikertScale;
  origin?: PhotoOrigin;
};
export const score = (likelihood: KyLikertScale, severity: KyLikertScale) =>
  likelihood * severity;
export function shortText(value: unknown, limit = 30): value is string {
  return (
    typeof value === "string" && !!value.trim() && [...value].length <= limit
  );
}
function scale(value: unknown): value is KyLikertScale {
  return value === 1 || value === 2 || value === 3;
}
export function parseHazard(raw: unknown): PhotoHazard | null {
  if (!raw || typeof raw !== "object") return null;
  const {
    hazard,
    measure,
    likelihood,
    severity,
    residualLikelihood,
    residualSeverity,
    origin,
  } = raw as Partial<PhotoHazard>;
  if (
    !shortText(hazard) ||
    !shortText(measure) ||
    !scale(likelihood) ||
    !scale(severity) ||
    !scale(residualLikelihood) ||
    !scale(residualSeverity) ||
    score(residualLikelihood, residualSeverity) > score(likelihood, severity)
  )
    return null;
  return {
    hazard: hazard.trim(),
    measure: measure.trim(),
    likelihood,
    severity,
    residualLikelihood,
    residualSeverity,
    ...(origin === "ai" || origin === "edited" || origin === "added"
      ? { origin }
      : {}),
  };
}
export function parsePhotoAnalysis(raw: unknown) {
  if (!raw || typeof raw !== "object") return null;
  const { work, hazards } = raw as { work?: unknown; hazards?: unknown };
  if (!shortText(work) || !Array.isArray(hazards) || hazards.length > 7)
    return null;
  const unique = new Set<string>();
  const items = hazards
    .map((raw) => {
      // The model never decides who wrote a pair.
      const h = parseHazard(raw);
      if (h) delete h.origin;
      return h;
    })
    .filter((h): h is PhotoHazard => {
      if (!h || unique.has(h.hazard)) return false;
      unique.add(h.hazard);
      return true;
    })
    .sort(
      (a, b) =>
        score(b.likelihood, b.severity) - score(a.likelihood, a.severity),
    );
  return items.length >= 3 ? { work: work.trim(), hazards: items } : null;
}
/** 自分で足す組の既定。可能性2×重大性2 → 対策後1×2。 */
export function addedHazard(hazard: string, measure: string): PhotoHazard {
  return {
    hazard: hazard.trim(),
    measure: measure.trim(),
    likelihood: 2,
    severity: 2,
    residualLikelihood: 1,
    residualSeverity: 2,
    origin: "added",
  };
}
export function togglePriority(selected: number[], index: number) {
  if (selected.includes(index))
    return selected.filter((value) => value !== index);
  return [...selected.slice(0, 2), index];
}
export type PhotoParticipant = {
  name: string;
  kind: "sign" | "face";
  image: string;
};
export type PhotoRecord = {
  id: string;
  areaId: string;
  areaLabel: string;
  workDate: string;
  weather: string;
  work: string;
  photo: string;
  items: PhotoHazard[];
  participants: PhotoParticipant[];
  createdAt: string;
  /** 職長（確認者）。古い記録には無い。 */
  leader?: string;
  /** 今日の行動目標。古い記録には無い。 */
  goal?: string;
  /** 見本で作った記録（候補はAIではなく見本）。 */
  sample?: boolean;
};
/** 記録と用紙の最下行。職長の無い古い記録には付けない。 */
export function decisionLine(r: Pick<PhotoRecord, "leader" | "sample">) {
  if (!r.leader) return "";
  return (
    (r.sample
      ? "候補は見本から選び、"
      : "候補はAI（Google Gemini）が作成し、") +
    r.leader +
    " が確かめて決定"
  );
}
/** 優先1の対策から「〜しよう ヨシ！」の行動目標を作る。 */
export function actionGoal(measure: string) {
  const m = measure.trim().replace(/[。．.！!]+$/u, "");
  if (!m) return "";
  const stem = (n: number) => m.slice(0, m.length - n);
  let v = "";
  if (/(する|します)$/u.test(m)) v = m.replace(/(する|します)$/u, "しよう");
  else if (/ます$/u.test(m)) v = stem(2) + "ましょう";
  else if (/(来る|くる)$/u.test(m)) v = stem(2) + "こよう";
  else if (/(着る|見る|居る|寝る|出る|得る)$/u.test(m)) v = stem(1) + "よう";
  else if (/[えけげせぜてでねへべぺめれ]る$/u.test(m)) v = stem(1) + "よう";
  else {
    const godan: Record<string, string> = {
      う: "おう",
      く: "こう",
      ぐ: "ごう",
      す: "そう",
      つ: "とう",
      ぬ: "のう",
      ぶ: "ぼう",
      む: "もう",
      る: "ろう",
    };
    const tail = godan[m.slice(-1)];
    if (tail && !/[いしちにひみりぃ]る$/u.test(m)) v = stem(1) + tail;
    else if (tail && m.endsWith("る")) v = stem(1) + "よう";
  }
  return (v || m) + " ヨシ！";
}
const accidentTypes: [RegExp, string][] = [
  [/墜落|転落|踏み外/u, "墜落、転落"],
  [/飛来|落下|落ちて.*当た|物が落ち|倒れて.*当た/u, "飛来、落下"],
  [/はさま|挟ま|巻き込|巻込/u, "はさまれ、巻き込まれ"],
  [
    /ひかれ|轢か|激突され|重機.*(当た|接触)|車両.*(当た|接触)|バック/u,
    "激突され",
  ],
  [/激突|ぶつか/u, "激突"],
  [/転倒|つまず|躓|滑って|すべって|転ぶ/u, "転倒"],
  [/感電|漏電|充電部|電線/u, "感電"],
  [/爆発/u, "爆発"],
  [/火災|引火|燃え|火の粉/u, "火災"],
  [
    /有害|中毒|吸い込|吸入|シンナー|有機溶剤|酸欠|酸素欠乏|ガス/u,
    "有害物等との接触",
  ],
  [/崩壊|倒壊|崩れ|土砂|倒れ/u, "崩壊、倒壊"],
  [/熱中症|やけど|火傷|高温|低温/u, "高温・低温の物との接触"],
  [/おぼれ|溺/u, "おぼれ"],
  [/切れ|切る|こすれ|刃/u, "切れ、こすれ"],
];
export const accidentTypeNames: ReadonlySet<string> = new Set(
  accidentTypes.map(([, name]) => name),
);
/** 危険の文から厚労省の事故の型を1つ選ぶ。合わなければ null。 */
export function accidentType(hazard: string) {
  return accidentTypes.find(([re]) => re.test(hazard))?.[1] ?? null;
}
const plainWords = new Set(["作業", "現場", "工事", "準備", "確認", "場所"]);
/** 作業名から、似た死亡例を探す手がかりの語を最大3つ。 */
export function workWords(work: string) {
  return [
    ...new Set(
      (work.match(/[一-龥々]{2,6}|[ァ-ヴー]{2,8}/gu) ?? []).filter(
        (w) => !plainWords.has(w),
      ),
    ),
  ].slice(0, 3);
}
export function expiresAt(createdAt: string) {
  const date = new Date(createdAt);
  date.setUTCFullYear(date.getUTCFullYear() + 3);
  return date.toISOString();
}
export const PHOTO_BYTES = 1_500_000;
