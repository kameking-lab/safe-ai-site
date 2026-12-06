import { describe, it, expect } from "vitest";
import { sampleHazards as h } from "./photo-sample";
import {
  accidentType,
  actionGoal,
  addedHazard,
  decisionLine,
  editHazard,
  finalHazard,
  fixHarnessAnchor,
  isLadderFall,
  markOf,
  ownAccidentType,
  parseSkipped,
  skippedSerious,
  parsePhotoAnalysis,
  parseHazard,
  score,
  togglePriority,
  workWords,
} from "./photo-ky";

describe("写真KYの候補", () => {
  it("counts only complete distinct pairs and sorts by risk, preserving ties", () => {
    const out = parsePhotoAnalysis({
      work: "荷運び",
      hazards: [h[4], h[2], h[0], h[1], h[0], null],
    });
    expect(out?.hazards).toEqual([h[0], h[1], h[2], h[4]]);
    expect(score(3, 3)).toBe(9);
  });
  it.each([
    null,
    { work: "", hazards: h },
    { work: "長".repeat(31), hazards: h },
    { work: "運搬", hazards: h.slice(0, 2) },
    { work: "運搬", hazards: [...h, ...h] },
  ])("rejects unusable analysis", (input) =>
    expect(parsePhotoAnalysis(input)).toBeNull(),
  );
  it.each([
    { likelihood: 0 },
    { severity: 4 },
    { likelihood: 1.5 },
    { residualSeverity: "2" },
    { hazard: " " },
    { measure: "長".repeat(31) },
    { likelihood: 1, severity: 1, residualLikelihood: 2, residualSeverity: 1 },
  ])("drops invalid pair %j", (patch) =>
    expect(parseHazard({ ...h[0], ...patch })).toBeNull(),
  );
  it("retains full verified text and weather measures without widening the photo limit", () => {
    const measure = "資材の落下を防ぐために上部で工具を固定し、下で同時作業をする人が入らないよう区画する";
    expect(parseHazard({ ...h[0], inputSource: "text", measure })?.measure).toBe(measure);
    expect(parseHazard({ ...h[0], inputSource: "photo", measure })).toBeNull();
  });
  it("replaces the third priority when full and otherwise removes or appends in tap order", () => {
    const selected = [2, 0, 5];
    expect(togglePriority(selected, 3)).toEqual([2, 0, 3]);
    expect(togglePriority(togglePriority(selected, 0), 0)).toEqual([2, 5, 0]);
  });
});

describe("記録の見出しと印", () => {
  it.each([
    [
      "床端に手すりと中桟を先に付ける",
      "床端に手すりと中桟を先に付けよう ヨシ！",
    ],
    ["足場板を敷き直して固定する", "足場板を敷き直して固定しよう ヨシ！"],
    ["立入禁止の柵と見張りを置く", "立入禁止の柵と見張りを置こう ヨシ！"],
    ["手順を守る", "手順を守ろう ヨシ！"],
    ["保護具を着る", "保護具を着よう ヨシ！"],
    ["はしごを降りる", "はしごを降りよう ヨシ！"],
    ["ヘルメット着用", "ヘルメット着用 ヨシ！"],
  ])("turns %s into a short goal", (measure, goal) =>
    expect(actionGoal(measure)).toBe(goal),
  );
  it("maps hazards to accident types and picks work words", () => {
    expect(accidentType(h[0].hazard)).toBe("墜落、転落");
    expect(accidentType(h[3].hazard)).toBe("飛来、落下");
    expect(accidentType(h[5].hazard)).toBe("転倒");
    expect(accidentType("ローラーに手が巻き込まれる")).toBe(
      "はさまれ、巻き込まれ",
    );
    expect(accidentType("シンナーを吸い込む")).toBe("有害物等との接触");
    expect(accidentType("腰を痛める")).toBeNull();
    expect(workWords("足場の上での外壁の作業")).toEqual(["足場", "外壁"]);
    expect(workWords("足場上の外壁塗装 手すりのない端から墜落")).toEqual(["足場", "外壁", "塗装"]);
    expect(workWords("移動式クレーンで吊り荷を下ろす")).toEqual(["移動式クレーン", "吊り荷"]);
  });
  it("keeps who wrote a pair, but never takes it from the model", () => {
    expect(parseHazard({ ...h[0], origin: "added" })?.origin).toBe("added");
    expect(parseHazard({ ...h[0], origin: "x" })).not.toHaveProperty("origin");
    const out = parsePhotoAnalysis({
      work: "運搬",
      hazards: h.slice(0, 3).map((x) => ({ ...x, origin: "added" })),
    });
    expect(out?.hazards.every((x) => !("origin" in x))).toBe(true);
    expect(addedHazard(" 落ちる ", " 押さえる ")).toMatchObject({
      hazard: "落ちる",
      likelihood: 2,
      severity: 2,
      residualLikelihood: 1,
      residualSeverity: 2,
      origin: "added",
    });
    expect(markOf({ ...h[0], origin: "ai" })).toBe("AI");
    expect(markOf({ ...h[0], origin: "ai" }, true)).toBe("見本");
    expect(markOf(h[0])).toBe("");
    // どの経路でも同じ一文。
    expect(decisionLine({ leader: "山田" })).toBe(
      "この記録の危険と対策は、職長が確かめて決定",
    );
    expect(decisionLine({})).toBe("");
  });
});

describe("書き換えたとき（危険か対策を変えると、関係する点数は未記入）", () => {
  const ai = { ...h[0], origin: "ai" as const };
  it("turns a rewritten hazard into an added pair and returns the AI candidate", () => {
    const { item, restored } = editHazard(ai, { hazard: "荷を落とす" });
    expect(item).toMatchObject({
      hazard: "荷を落とす",
      measure: "",
      likelihood: null,
      severity: null,
      residualLikelihood: null,
      residualSeverity: null,
      origin: "added",
      prev: { measure: h[0].measure, likelihood: 3, severity: 3 },
    });
    expect(restored).toEqual(ai);
    // 足した組をもう一度書き換えても、戻す候補は無い。
    const again = editHazard(item, { hazard: "荷を落として当たる" });
    expect(again.restored).toBeNull();
    expect(again.item.prev).toMatchObject({ measure: h[0].measure });
    expect(parseHazard(item)).toMatchObject({ measure: "", likelihood: null });
  });
  it("blanks only the scores after a measure edit and keeps the AI original", () => {
    const { item, restored } = editHazard(ai, { measure: "手すりを付ける" });
    expect(restored).toBeNull();
    expect(item).toMatchObject({
      likelihood: 3,
      severity: 3,
      residualLikelihood: null,
      residualSeverity: null,
      origin: "edited",
      base: ai,
      prev: { residualLikelihood: 1, residualSeverity: 3 },
    });
    // その後に危険を書き換えると、戻るのは元のAIの候補。
    expect(editHazard(item, { hazard: "別の危険" }).restored).toEqual(ai);
    expect(finalHazard(item)).not.toHaveProperty("base");
    expect(finalHazard(item)).not.toHaveProperty("prev");
    // 同じ値なら何も変えない。
    expect(editHazard(ai, { severity: 3 }).item).toBe(ai);
  });
  it("lists unselected serious AI candidates only", () => {
    const list = [
      ai,
      { ...h[1], origin: "ai" as const },
      { ...h[3], origin: "ai" as const },
      { ...h[0], hazard: "足した", origin: "added" as const },
    ];
    expect(skippedSerious(list, [0])).toEqual([
      { hazard: h[1].hazard, measure: h[1].measure },
    ]);
    expect(parseSkipped(undefined)).toEqual([]);
    expect(parseSkipped([{ hazard: "落ちる", measure: "" }])).toBeNull();
    expect(parseSkipped(Array(8).fill({ hazard: "a", measure: "b" }))).toBeNull();
  });
  it("matches own hazards to one type only, and not on negation", () => {
    expect(ownAccidentType("脚立から墜落する")).toBe("墜落、転落");
    expect(ownAccidentType("高所作業なし")).toBeNull();
    expect(ownAccidentType("墜落の心配はない")).toBeNull();
    expect(ownAccidentType("手すりのない床端から墜落する")).toBe("墜落、転落");
    // 2つの型に当たるときは付けない。
    expect(ownAccidentType("転倒して感電する")).toBeNull();
    expect(ownAccidentType("重機に激突される")).toBe("激突され");
  });
  it("sorts ties by severity and keeps up to two checks", () => {
    const low = { ...h[0], hazard: "低い", likelihood: 3 as const, severity: 2 as const, residualLikelihood: 1 as const, residualSeverity: 2 as const };
    const high = { ...h[0], hazard: "高い", likelihood: 2 as const, severity: 3 as const, residualLikelihood: 1 as const, residualSeverity: 3 as const };
    const out = parsePhotoAnalysis({
      work: "運搬",
      hazards: [low, high, h[5]],
      checks: ["電線との距離", "電線との距離", "地中の埋設物", "三つ目"],
    });
    expect(out?.hazards.map((x) => x.hazard)).toEqual(["高い", "低い", h[5].hazard]);
    expect(out?.checks).toEqual(["電線との距離", "地中の埋設物"]);
    // AIの組は点数が欠けていれば使わない。
    expect(
      parsePhotoAnalysis({ work: "運搬", hazards: [{ ...h[0], severity: null }, h[1], h[2]] }),
    ).toBeNull();
  });
  // 脚立・はしごからの墜落は、低い高さでも頭を打って亡くなる（監修の判断、2026-12）。
  it("脚立・はしごからの墜落・転落は重大性3にする。物の落下や人の手で直した組は変えない", () => {
    const ladder = {
      hazard: "脚立の天板に乗りバランスを崩して墜落する",
      measure: "天板に乗らず可搬式作業台を使う",
      likelihood: 2 as const,
      severity: 2 as const,
      residualLikelihood: 1 as const,
      residualSeverity: 1 as const,
    };
    const tool = { ...ladder, hazard: "脚立上で工具を落とし下の人に当たる", measure: "工具に落下防止コードを付ける" };
    const ground = { ...ladder, hazard: "はしごを踏み外して転落する", measure: "地上で組み立ててから取り付ける" };
    const out = parsePhotoAnalysis({ work: "天井の作業", hazards: [ladder, tool, ground] });
    const byHazard = (t: string) => out?.hazards.find((x) => x.hazard === t);
    expect(byHazard(ladder.hazard)).toMatchObject({ severity: 3, residualSeverity: 3, residualLikelihood: 1 });
    expect(byHazard(tool.hazard)).toMatchObject({ severity: 2, residualSeverity: 1 });
    // 高さそのものを無くす対策なら、対策後の重大性はAIの値のまま。
    expect(byHazard(ground.hazard)).toMatchObject({ severity: 3, residualSeverity: 1 });
    // 重大性3の組が先に並ぶ。
    expect(out?.hazards[0].severity).toBe(3);
    expect(isLadderFall("天板に乗り無理な姿勢で作業し転落する")).toBe(true);
    expect(isLadderFall("段差の縁に脚立を置き脚立ごと転倒する")).toBe(true);
    expect(isLadderFall("段差付近のマットで脚立が傾き転倒して負傷する")).toBe(true);
    expect(isLadderFall("脚立の近くのコードにつまずいて転倒する")).toBe(false);
    expect(isLadderFall("床に散乱したコードにつまずいて転倒する")).toBe(false);
    // 人が書いた組（記録・下書き）は書き換えない。
    expect(parseHazard({ ...ladder, origin: "added" })).toMatchObject({ severity: 2 });
  });
  it("フルハーネスのフックを手すりに掛ける対策は、取付け設備に直す", () => {
    expect(fixHarnessAnchor("フルハーネスを適切に手すりへ緊結する")).toBe("フルハーネスを適切に指定の取付設備へ緊結する");
    expect(fixHarnessAnchor("フルハーネスのフックを手すり等に常時掛ける")).toBe("フルハーネスのフックを指定の取付設備に常時掛ける");
    // 30字を超えるなら短い言い方。
    const long = fixHarnessAnchor("身を乗り出さずフルハーネスのフックを手すりに掛けて作業する");
    expect(long).toContain("取付設備に掛けて");
    expect([...long].length).toBeLessThanOrEqual(30);
    // 指定の取付け先と書いてあるもの・手すりを設ける対策は変えない。
    expect(fixHarnessAnchor("メーカー指定の手すりにフックを掛ける")).toBe("メーカー指定の手すりにフックを掛ける");
    expect(fixHarnessAnchor("指定の手すりにフックを固定する")).toBe("指定の取付設備にフックを固定する");
    expect(fixHarnessAnchor("指定工具を持ちフックを手すりに掛ける")).toBe("指定工具を持ちフックを指定の取付設備に掛ける");
    expect(fixHarnessAnchor("フックを手すりに掛けない")).toBe("フックを手すりに掛けない");
    expect(fixHarnessAnchor("床端に手すりと中桟を先に付ける")).toBe("床端に手すりと中桟を先に付ける");
    const out = parsePhotoAnalysis({
      work: "高所作業車での点検",
      hazards: [{ ...h[0], measure: "フルハーネスを手すりに掛ける" }, h[1], h[2]],
    });
    expect(out?.hazards.map((x) => x.measure)).toContain("フルハーネスを指定の取付設備に掛ける");
  });
});
