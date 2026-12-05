import { describe, it, expect } from "vitest";
import { sampleHazards as h } from "./photo-sample";
import {
  accidentType,
  actionGoal,
  addedHazard,
  decisionLine,
  markOf,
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
    expect(decisionLine({ leader: "山田" })).toBe(
      "候補はAI（Google Gemini）が作成し、山田 が確かめて決定",
    );
    expect(decisionLine({ leader: "見本 太郎", sample: true })).toBe(
      "候補は見本から選び、見本 太郎 が確かめて決定",
    );
    expect(decisionLine({})).toBe("");
  });
});
