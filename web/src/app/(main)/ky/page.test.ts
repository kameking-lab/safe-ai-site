import { describe, expect, it } from "vitest";
import { legacyKyTarget } from "@/lib/ky/creator-redirect";

describe("以前のKY URLからの転送", () => {
  it("用紙と写真を同じ入口に送る", () => {
    expect(legacyKyTarget({})).toBe("/ky");
    expect(legacyKyTarget({}, "photo")).toBe("/ky?mode=photo");
  });
  it("対応する引き継ぎだけを残し、自由文や下書きIDを落とす", () => {
    expect(legacyKyTarget({ industry: "construction", topic: "scaffold" })).toBe("/ky?industry=construction&topic=scaffold");
    expect(legacyKyTarget({ q: "非公開の作業", payload: "private-data", fromDiary: "private-id", preset: "ladder" }))
      .toBe("/ky?preset=ladder");
  });
});
