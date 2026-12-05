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
  // 本物のAIで試すと、正しく直した答えを捨てていた形（24件中4件）。
  it("漢数字を算用数字に直しても同じ数なら通す。数が変われば通さない", () => {
    expect(acceptCorrection("三階の開口部 三人一組で作業", "3階の開口部。3人1組で作業。")).toBe("3階の開口部。3人1組で作業。");
    expect(acceptCorrection("高さ二メートル以上", "高さ2メートル以上。")).toBe("高さ2メートル以上。");
    expect(acceptCorrection("二十分休憩", "20分休憩。")).toBe("20分休憩。");
    expect(acceptCorrection("高さ二メートル以上", "高さ12メートル以上。")).toBeNull();
    expect(acceptCorrection("十分に換気", "十分に換気する。")).toBe("十分に換気する。");
    // ひらがなの数は確かめられないので、数字に直した答えは使わない（元の文のまま）。
    expect(acceptCorrection("たかさにめーとる", "高さ2メートル")).toBeNull();
  });
  it("言いよどみが多い短い発言は、消しても削りすぎにしない", () => {
    expect(acceptCorrection("えーと えーと あのー えー その 足場の えー 点検 えー お願いします", "足場の点検をお願いします。")).toBe("足場の点検をお願いします。");
    expect(acceptCorrection("足場の手すりと開口部の蓋を確認する", "足場。")).toBeNull();
  });
  it("段落の改行は詰め、文の間に空白を残さない", () => {
    expect(acceptCorrection("まず型枠 次に打設", "まず型枠です。\n\n次に打設です。")).toBe("まず型枠です。次に打設です。");
  });
});
