import { describe, it, expect } from "vitest";
import { sampleHazards as h } from "./photo-sample";
import {
  parsePhotoAnalysis,
  parseHazard,
  score,
  togglePriority,
} from "./photo-ky";

describe("写真KYの候補", () => {
  it("counts only complete distinct pairs and sorts by risk, preserving ties", () => {
    const out = parsePhotoAnalysis({
      work: "荷運び",
      hazards: [h[4], h[2], h[0], h[1], h[0], null],
    });
    expect(out?.hazards).toEqual([h[0], h[2], h[1], h[4]]);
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
