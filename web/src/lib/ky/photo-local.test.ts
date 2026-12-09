import { expect, it } from "vitest";
import { sampleHazards } from "./photo-sample";
import { validPhotoDraft } from "./photo-local";

const draft = {
  savedAt: new Date().toISOString(),
  step: 3,
  areaId: "kanagawa-yokohama",
  placeLabel: "",
  date: "2026-12-05",
  weather: "未確認",
  description: "荷運び",
  photo: "",
  faces: undefined,
  work: "荷運び",
  hazards: [...sampleHazards, { ...sampleHazards[0], origin: "added" }],
  selected: [6],
  participants: [],
  analysisKey: "\n荷運び",
  leader: "佐藤",
  goal: null,
};

it("restores one chosen pair, its origin, the leader and the auto goal", () => {
  const d = validPhotoDraft(draft)!;
  expect(d.step).toBe(3);
  expect(d.selected).toEqual([6]);
  expect(d.hazards[6].origin).toBe("added");
  expect(d.leader).toBe("佐藤");
  expect(d).not.toHaveProperty("goal");
  expect(validPhotoDraft({ ...draft, goal: "上を見て ヨシ！" })?.goal).toBe(
    "上を見て ヨシ！",
  );
  expect(validPhotoDraft({ ...draft, selected: [] })?.step).toBe(2);
});
