import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { shikakuBeppyoArticles } from "./shikaku-beppyo.generated";

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

describe("安衛則 別表第三・安衛令 別表第七（e-Gov の逐語スナップショット）", () => {
  it("別表第三の23行と別表第七を持ち、各行の本文hashが一致する", () => {
    const rows = shikakuBeppyoArticles.filter((a) => a.articleNum.startsWith("別表第三"));
    expect(rows).toHaveLength(23);
    expect(shikakuBeppyoArticles.filter((a) => a.articleNum === "別表第七")).toHaveLength(1);
    for (const article of shikakuBeppyoArticles) {
      expect(sha256(JSON.stringify([article.law, article.articleNum, article.text]))).toBe(
        article.contentHash,
      );
      expect(article.sourceUrl).toMatch(/^https:\/\/laws\.e-gov\.go\.jp\/law\//);
      expect(article).toMatchObject({
        sourceKind: "egov-fulltext-snapshot",
        verificationStatus: "snapshot-hash-verified",
      });
    }
  });

  it.each([
    ["令第二十条第十二号の業務のうち令別表第七第一号又は第二号", "車両系建設機械（整地・運搬・積込み用及び掘削用）運転技能講習を修了した者"],
    ["令第二十条第十五号の業務", "高所作業車運転技能講習を修了した者"],
    ["令第二十条第十一号の業務", "フォークリフト運転技能講習を修了した者"],
    ["令第二十条第十六号の業務", "玉掛け技能講習を修了した者"],
    ["つり上げ荷重が五トン未満の移動式クレーン", "小型移動式クレーン運転技能講習を修了した者"],
  ])("「%s」の行に「%s」がある", (upper, qualification) => {
    const row = shikakuBeppyoArticles.find((a) => a.articleNum.includes(upper));
    expect(row?.text).toContain(qualification);
  });

  it("高所作業車・車両系建設機械の行に免許は書かれていない", () => {
    for (const upper of ["令第二十条第十五号の業務", "令別表第七第一号又は第二号"]) {
      const row = shikakuBeppyoArticles.find((a) => a.articleNum.includes(upper));
      expect(row?.text).not.toMatch(/免許/);
    }
  });

  it("別表第七に掘削用機械（ドラグ・シヨベル）がある", () => {
    const table = shikakuBeppyoArticles.find((a) => a.articleNum === "別表第七");
    expect(table?.text).toContain("二　掘削用機械");
    expect(table?.text).toContain("ドラグ・シヨベル");
  });
});
