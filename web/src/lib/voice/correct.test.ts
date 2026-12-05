import { describe, expect, it } from "vitest";
import { acceptCorrection } from "./correct";

describe("音声入力のAI補正の検査", () => {
  it("句読点と同音の直しは通す", () => {
    expect(acceptCorrection("あしばのてすりの高さはなんセンチ", "足場の手すりの高さは何センチ？")).toBe("足場の手すりの高さは何センチ？");
  });
  it("内容を足しすぎた答え・空の答えは通さない", () => {
    expect(acceptCorrection("足場の手すり", "足場の手すりは高さ85cm以上が必要で、中さんも設けなければなりません。")).toBeNull();
    expect(acceptCorrection("足場の手すり", "")).toBeNull();
    expect(acceptCorrection("足場の手すり", 123)).toBeNull();
  });
});
