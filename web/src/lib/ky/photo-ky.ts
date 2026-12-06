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
/** null は「未記入」（危険や対策を書き換えて空になった点数）。 */
export type PhotoScale = KyLikertScale | null;
export type PhotoHazard = {
  hazard: string;
  likelihood: PhotoScale;
  severity: PhotoScale;
  measure: string;
  residualLikelihood: PhotoScale;
  residualSeverity: PhotoScale;
  origin?: PhotoOrigin;
  inputSource?: "photo" | "text" | "weather";
  reason?: string;
};
/** 編集中の組だけが持つ、元のAIの候補と変更前の内容。記録には残さない。 */
export type EditingHazard = PhotoHazard & {
  base?: PhotoHazard;
  prev?: Partial<PhotoHazard>;
};
export const blank = "未記入";
export const score = (likelihood: KyLikertScale, severity: KyLikertScale) =>
  likelihood * severity;
/** 点数（積）。どちらかが未記入なら null。 */
export function points(likelihood: PhotoScale, severity: PhotoScale) {
  return likelihood && severity ? likelihood * severity : null;
}
/** 「2×3」か「未記入」。 */
export function pairText(likelihood: PhotoScale, severity: PhotoScale) {
  return likelihood && severity ? likelihood + "×" + severity : blank;
}
/** 「対策前 2×3 → 対策をした場合 1×3」。 */
export function scoreLine(h: PhotoHazard) {
  return (
    "対策前 " +
    pairText(h.likelihood, h.severity) +
    " → 対策をした場合 " +
    pairText(h.residualLikelihood, h.residualSeverity)
  );
}
export function shortText(value: unknown, limit = 30): value is string {
  return (
    typeof value === "string" && !!value.trim() && [...value].length <= limit
  );
}
function scale(value: unknown): value is KyLikertScale {
  return value === 1 || value === 2 || value === 3;
}
const scaleOrBlank = (value: unknown): value is PhotoScale =>
  value === null || scale(value);
/**
 * 記録・下書き・サーバーで受ける組。書き換えのあとの未記入（null・空の対策）を許す。
 * 4つの点数がそろうときだけ「対策をした場合」は対策前以下。
 */
export function parseHazard(raw: unknown): PhotoHazard | null {
  if (!raw || typeof raw !== "object") return null;
  const {
    hazard,
    measure,
    likelihood,
    severity,
    residualLikelihood,
    residualSeverity,
    origin, inputSource, reason,
  } = raw as Partial<PhotoHazard>;
  const measureLimit = inputSource === "text" || inputSource === "weather" ? 120 : 30;
  const before = points(likelihood ?? null, severity ?? null),
    after = points(residualLikelihood ?? null, residualSeverity ?? null);
  if (
    !shortText(hazard) ||
    !(measure === "" || shortText(measure, measureLimit)) ||
    !scaleOrBlank(likelihood) ||
    !scaleOrBlank(severity) ||
    !scaleOrBlank(residualLikelihood) ||
    !scaleOrBlank(residualSeverity) ||
    (before !== null && after !== null && after > before)
  )
    return null;
  return {
    hazard: hazard.trim(),
    measure: measure.trim(),
    likelihood,
    severity,
    residualLikelihood,
    residualSeverity,
    ...(inputSource === "photo" || inputSource === "text" || inputSource === "weather" ? { inputSource } : {}),
    ...(shortText(reason, 120) ? { reason } : {}),
    ...(origin === "ai" || origin === "edited" || origin === "added"
      ? { origin }
      : {}),
  };
}
const ladderWords = /脚立|はしご|梯子|ハシゴ|天板|踏(?:み)?ざん|踏(?:み)?桟|踏み台|作業台/u;
const personFalls = /墜落|転落|落ちる|落ちて|踏み外|倒れ|ごと転倒|(?:脚立|はしご|梯子)が[^。]{0,8}転倒/u;
const thingFalls = /当た|直撃|落下させ|落とし/u;
const heightRemoved = /地上で|床上で|脚立を使わ|はしごを使わ|梯子を使わ|高所作業車/u;
/**
 * 脚立・はしごからの墜落・転落か（物の落下は除く）。
 * 低い高さでも頭を打って亡くなるため、重大性は3（2026-12 監修の判断）。
 */
export function isLadderFall(hazard: string) {
  return (
    ladderWords.test(hazard) &&
    personFalls.test(hazard) &&
    !thingFalls.test(hazard)
  );
}
/** 脚立・はしごの墜落は重大性3。対策後も、高さを無くす対策でなければ3のまま。 */
function ladderSeverity(h: PhotoHazard): PhotoHazard {
  if (!isLadderFall(h.hazard)) return h;
  const out = { ...h, severity: 3 as const };
  if (!heightRemoved.test(h.measure)) out.residualSeverity = 3;
  // 対策後の積は対策前以下に保つ。
  if ((points(out.residualLikelihood, out.residualSeverity) ?? 0) > (points(out.likelihood, out.severity) ?? 0))
    out.residualLikelihood = out.likelihood;
  return out;
}
/** メーカーが取付け先として指定した場合を除き、手すりにフックを掛ける対策を検出する。 */
const handrailAnchor =
  /(メーカー(?:が指定した|指定の)|指定(?:された|の))?手すり(?:等)?(?=(?:に|へ)[^。、]{0,8}?(?:掛け|かけ|緊結|接続|取り付け|取付け|固定)(?!ない|ず|ては|しない|せず))/u;
/**
 * フルハーネスのフックを手すりに掛ける対策は、取付け設備に掛ける文に直す。
 * 30字を超えるときは短い言い方にする（2026-12 監修の判断）。
 */
export function fixHarnessAnchor(measure: string) {
  if (!/フルハーネス|フック|ランヤード|墜落制止/u.test(measure))
    return measure;
  const anchor = handrailAnchor.exec(measure);
  if (!anchor || anchor[1]?.startsWith("メーカー")) return measure;
  for (const word of ["指定の取付設備", "取付設備"]) {
    const fixed = measure.replace(handrailAnchor, word);
    if ([...fixed].length <= 30) return fixed;
  }
  return "フックを指定の取付設備に掛ける";
}
/** AIの組は、文と点数がすべてそろったものだけ。 */
function parseAiHazard(raw: unknown): PhotoHazard | null {
  const parsed = parseHazard(raw);
  if (
    !parsed ||
    !shortText(parsed.measure) ||
    points(parsed.likelihood, parsed.severity) === null ||
    points(parsed.residualLikelihood, parsed.residualSeverity) === null
  )
    return null;
  const h = ladderSeverity({ ...parsed, measure: fixHarnessAnchor(parsed.measure) });
  delete h.origin;
  return h;
}
const rank = (h: PhotoHazard) => points(h.likelihood, h.severity) ?? 0;
export function parsePhotoAnalysis(raw: unknown) {
  if (!raw || typeof raw !== "object") return null;
  const { work, hazards, checks } = raw as {
    work?: unknown;
    hazards?: unknown;
    checks?: unknown;
  };
  if (!shortText(work) || !Array.isArray(hazards) || hazards.length > 7)
    return null;
  const unique = new Set<string>();
  const items = hazards
    // The model never decides who wrote a pair.
    .map(parseAiHazard)
    .filter((h): h is PhotoHazard => {
      if (!h || unique.has(h.hazard)) return false;
      unique.add(h.hazard);
      return true;
    })
    // 同点なら重大性の高いほうが上。
    .sort((a, b) => rank(b) - rank(a) || (b.severity ?? 0) - (a.severity ?? 0));
  if (items.length < 3) return null;
  // 写真にも説明にも根拠の無い危険は、点数なしの「現場で確かめること」に0〜2行。
  const lines = Array.isArray(checks)
    ? [
        ...new Set(
          checks
            .filter((c): c is string => shortText(c))
            .map((c) => c.trim())
            .filter((c) => !unique.has(c)),
        ),
      ].slice(0, 2)
    : [];
  return { work: work.trim(), hazards: items, checks: lines };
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
const keep = [
  "measure",
  "likelihood",
  "severity",
  "residualLikelihood",
  "residualSeverity",
] as const;
/** 変更前の内容。空の欄は、その前に残っていた値を使う。 */
function prevOf(old: EditingHazard): Partial<PhotoHazard> {
  const prev: Partial<PhotoHazard> = { ...old.prev };
  for (const k of keep) {
    const v = old[k];
    if (v !== null && v !== "") Object.assign(prev, { [k]: v });
  }
  return prev;
}
function plain(h: EditingHazard): PhotoHazard {
  const { base, prev, ...rest } = h;
  void base;
  void prev;
  return rest;
}
/**
 * 危険か対策を変えると、関係する点数は未記入になる（AIは呼ばない）。
 * 危険の文を書き換えた組は、点数と対策を空にして「追加」に。元のAIの候補は restored で返す
 * （選ばなかった側へ戻す）。対策だけなら「対策をした場合」の点数だけを空にし、印は「修正」。
 */
export function editHazard(
  old: EditingHazard,
  patch: Partial<PhotoHazard>,
): { item: EditingHazard; restored: PhotoHazard | null } {
  const changed = (Object.keys(patch) as (keyof PhotoHazard)[]).filter(
    (k) => patch[k] !== old[k],
  );
  if (!changed.length) return { item: old, restored: null };
  const own = old.origin === "added";
  const base: PhotoHazard | undefined = own
    ? undefined
    : (old.base ?? { ...plain(old), origin: "ai" });
  if (changed.includes("hazard"))
    return {
      item: {
        hazard: patch.hazard ?? "",
        measure: "",
        likelihood: null,
        severity: null,
        residualLikelihood: null,
        residualSeverity: null,
        origin: "added",
        prev: prevOf(old),
      },
      restored: base ?? null,
    };
  const item: EditingHazard = {
    ...old,
    ...patch,
    origin: own ? "added" : "edited",
    ...(base ? { base } : {}),
  };
  if (changed.includes("measure")) {
    item.residualLikelihood = null;
    item.residualSeverity = null;
    item.prev = prevOf(old);
  }
  return { item, restored: null };
}
/** 記録に残す形（元の候補と変更前の内容は外す）。 */
export function finalHazard(h: EditingHazard): PhotoHazard {
  return { ...plain(h), origin: h.origin ?? "ai" };
}
export type SkippedHazard = { hazard: string; measure: string };
/** 今回の組に選ばなかった重大な候補（AIの案。職長が足した組は除く）。 */
export function skippedSerious(
  hazards: EditingHazard[],
  selected: number[],
): SkippedHazard[] {
  return hazards
    .filter((h, i) => !selected.includes(i) && h.origin !== "added")
    .map((h) => h.base ?? h)
    .filter((h) => h.severity === 3 && h.measure)
    .map(({ hazard, measure }) => ({ hazard, measure }));
}
export function parseSkipped(raw: unknown): SkippedHazard[] | null {
  if (raw === undefined) return [];
  if (!Array.isArray(raw) || raw.length > 7) return null;
  const out: SkippedHazard[] = [];
  for (const v of raw) {
    const { hazard, measure } = (v ?? {}) as Partial<SkippedHazard>;
    if (!shortText(hazard) || !shortText(measure)) return null;
    out.push({ hazard: hazard.trim(), measure: measure.trim() });
  }
  return out;
}
export const skippedTitle = "今回の組に選ばなかった重大な候補（対策はAIの案）";
export const skippedNote = "今日の作業に当たるかは職長が判断";
export function togglePriority(selected: number[], index: number) {
  if (selected.includes(index))
    return selected.filter((value) => value !== index);
  return [...selected.slice(0, 2), index];
}
export type PhotoParticipant = {
  name: string;
  kind: "sign" | "face" | "check";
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
  /** 今回の組に選ばなかった重大な候補。古い記録には無い。 */
  skipped?: SkippedHazard[];
};
export const decisionText = "この記録の危険と対策は、職長が確かめて決定";
/** 記録と用紙の最下行（どの経路でも同じ文）。職長の無い古い記録には付けない。 */
export function decisionLine(r: Pick<PhotoRecord, "leader">) {
  return r.leader ? decisionText : "";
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
const negation = /(?:は|も)(?:なし|無し|ない|ありません)|(?:なし|無し|ない|ません)[。．]?$/u;
/**
 * 職長が足した・書き換えた危険の型。否定語があるときや、型が2つ以上当たるときは付けない
 * （違う型が付くより、付かないほうがよい）。
 */
export function ownAccidentType(hazard: string) {
  if (negation.test(hazard.trim())) return null;
  const hits = new Set(
    accidentTypes.filter(([re]) => re.test(hazard)).map(([, name]) => name),
  );
  // 「激突され」は「激突」も含む。
  if (hits.has("激突され")) hits.delete("激突");
  return hits.size === 1 ? [...hits][0] : null;
}
const plainWords = new Set(["作業", "現場", "工事", "準備", "確認", "場所"]);
/** 死亡例の文にもよく出る、作業・設備・場所の語。似た死亡例はこの語の一致で選ぶ。 */
const WORK_TERMS = [
  "足場", "屋根", "脚立", "はしご", "開口部", "吹抜け", "階段", "外壁", "天井",
  "移動式クレーン", "クレーン", "玉掛け", "吊り荷", "高所作業車", "バックホウ", "ショベル",
  "掘削", "法面", "土砂", "鉄骨", "型枠", "鉄筋", "コンクリート", "解体", "塗装",
  "溶接", "電線", "配線", "トラック", "荷台", "フォークリフト", "ローラー", "道路", "交通",
  "伐採", "立木", "スレート",
];
/** 作業の説明と危険の文から、似た死亡例を探す手がかりの語を最大3つ（出てくる順）。 */
export function workWords(text: string) {
  const found = WORK_TERMS.filter((t) => text.includes(t))
    // 「移動式クレーン」があれば「クレーン」は重ねない。
    .filter((t, _, all) => !all.some((o) => o !== t && o.includes(t)))
    .sort((a, b) => text.indexOf(a) - text.indexOf(b));
  if (found.length) return found.slice(0, 3);
  return [
    ...new Set(
      (text.match(/[一-龥々]{2,6}|[ァ-ヴー]{2,8}/gu) ?? []).filter(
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
