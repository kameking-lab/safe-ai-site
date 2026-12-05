import { describe, expect, it } from "vitest";
import { AI_CAUSE_SYSTEM_PROMPT, buildAiCausePrompt, validateAiCause } from "./ai-cause";

const record = {
  id: "2023-D-000024",
  description:
    "RC2階建て元保養所の外壁・屋根塗装工事。足場の外側に張った水滴飛散防止用ブルーシートの取り外しを被災者が一人で行っていた。被災者が足場直下の地面に倒れていた。",
  industry: "建設業",
  type: "墜落、転落",
  cause: "仮設物、建築物、構築物等",
};

const good = {
  cause: "足場の外側で、墜落を防ぐ設備も合図もないまま一人で作業した",
  measures: ["足場の外側の作業には手すりと安全ネットを先に付ける", "シートの取り外しは2人で行い、手順を決める", "フルハーネスを着け、親綱に掛けてから外側に出る"],
};

describe("事故事例のAI「原因と対策3つ」の検査", () => {
  it("決まりに合う答えは通す", () => {
    expect(validateAiCause(good, record)).toEqual(good);
  });

  it("条文番号・法令名を書いた答えは通さない", () => {
    expect(validateAiCause({ ...good, measures: ["安衛則第519条に従い手すりを付ける", good.measures[1], good.measures[2]] }, record)).toBeNull();
    expect(validateAiCause({ ...good, cause: "労働安全衛生規則に基づく措置がなかった" }, record)).toBeNull();
  });

  it("事例に無い数字を作った答えは通さない", () => {
    expect(validateAiCause({ ...good, cause: "高さ6mの足場の外側で一人で作業した" }, record)).toBeNull();
    // 事例にある数字（2階建て）は使ってよい
    expect(validateAiCause({ ...good, cause: "2階建ての足場の外側で、墜落を防ぐ設備なしに一人で作業した" }, record)).not.toBeNull();
  });

  it("ふつうの言葉（作業方法の・工法の）は法令名と取り違えず、数字は丸ごと比べる", () => {
    expect(validateAiCause({ ...good, measures: ["作業方法の手順書を作り、外側の作業前に確認する", good.measures[1], good.measures[2]] }, record)).not.toBeNull();
    const withSeventeen = { ...record, description: record.description + "作業員は17名だった。" };
    expect(validateAiCause({ ...good, cause: "高さ7mの足場の外側で一人で作業した" }, withSeventeen)).toBeNull();
    expect(validateAiCause({ ...good, cause: "三人で足場の外側の作業をしていた" }, record)).toBeNull();
  });

  it("「十分な」「不十分」は数字（10分）と取り違えない。「十分間」「二十分」は数字として比べる", () => {
    // 本物のAIの答えで、28件中4件がこの取り違えで捨てられていた。
    expect(validateAiCause({ ...good, cause: "強度が不十分な手すりに器具を掛けて作業した" }, record)).not.toBeNull();
    expect(validateAiCause({ ...good, measures: ["十分な強度の親綱を先に張る", good.measures[1], good.measures[2]] }, record)).not.toBeNull();
    expect(validateAiCause({ ...good, cause: "十分間ほど一人で足場の外側の作業をした" }, record)).toBeNull();
    expect(validateAiCause({ ...good, cause: "二十分ほど一人で足場の外側の作業をした" }, record)).toBeNull();
  });

  it("指示は、書かれていない不備を断定させず、効かない保護具を挙げさせない", () => {
    expect(AI_CAUSE_SYSTEM_PROMPT).toContain("事実として書かない");
    expect(AI_CAUSE_SYSTEM_PROMPT).toContain("効かない対策は書かない");
    expect(AI_CAUSE_SYSTEM_PROMPT).toContain("「安全帯」ではなく「墜落制止用器具」");
  });

  it("長すぎる・3つでない・同じ対策の重複は通さない", () => {
    expect(validateAiCause({ ...good, cause: "あ".repeat(61) }, record)).toBeNull();
    expect(validateAiCause({ ...good, measures: good.measures.slice(0, 2) }, record)).toBeNull();
    expect(validateAiCause({ ...good, measures: [good.measures[0], good.measures[0], good.measures[1]] }, record)).toBeNull();
    expect(validateAiCause("文章だけ", record)).toBeNull();
  });

  it("指示には事例の項目と発生状況を入れる", () => {
    const prompt = buildAiCausePrompt(record);
    expect(prompt).toContain("事故の型：墜落、転落");
    expect(prompt).toContain("ブルーシートの取り外し");
  });
});
