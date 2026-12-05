import { describe, expect, it } from "vitest";
import {
  buildPhotoKyPrompt,
  PHOTO_KY_INSTRUCTION,
  PHOTO_KY_MAX_OUTPUT_TOKENS,
  PHOTO_KY_THINKING_CONFIG,
} from "./photo-prompt";

describe("写真からKYの指示", () => {
  it("重大性は危険の元を変える対策のときだけ下げ、柵・立入禁止・保護具は可能性だけを下げる", () => {
    expect(PHOTO_KY_INSTRUCTION).toContain("対策後の重大性は対策前と同じにする");
    expect(PHOTO_KY_INSTRUCTION).toContain(
      "手すり・柵・ネット・立入禁止・誘導員・合図・保護具・点検は可能性だけを下げる",
    );
    // 以前の「囲い・離す」で重大性を下げる書き方に戻さない。
    expect(PHOTO_KY_INSTRUCTION).not.toContain("囲い・離す");
  });
  it("命に関わる危険は根拠のあるものだけ。見えない配線やガスは作らない", () => {
    expect(PHOTO_KY_INSTRUCTION).toContain("写真に見えるか文章にある、命に関わる危険");
    expect(PHOTO_KY_INSTRUCTION).toContain("見えない設備や状況（配線・ガス・天候など）を作らない");
  });
  it("写真と文章が食い違うときは、文章の作業も残し、食い違いを確かめることに書く", () => {
    expect(PHOTO_KY_INSTRUCTION).toContain("文章にある作業や危険も候補に残し");
    expect(PHOTO_KY_INSTRUCTION).toContain("食い違いを checks に1行書く");
  });
  it("対策は具体的に、用語は今の名前（フルハーネス）で", () => {
    expect(PHOTO_KY_INSTRUCTION).toContain("「注意する」「徹底する」「慎重に」で済ませない");
    expect(PHOTO_KY_INSTRUCTION).toContain("「安全帯」と書かない");
    expect(PHOTO_KY_INSTRUCTION).toContain("フックは手すりに掛けさせず");
    expect(PHOTO_KY_INSTRUCTION).toContain("高所作業車はバスケットの指定のフック掛け位置");
  });
  it("参考情報を後ろに付け、思考は少なく・上限は2048のまま", () => {
    expect(buildPhotoKyPrompt("晴れ")).toBe(
      PHOTO_KY_INSTRUCTION + "\n作業・天気の参考情報：晴れ",
    );
    expect(PHOTO_KY_THINKING_CONFIG.thinkingLevel).toBe("LOW");
    expect(PHOTO_KY_MAX_OUTPUT_TOKENS).toBe(2048);
  });
});
