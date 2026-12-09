import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifiedPrimaryNoticeArticles } from "./verified-primary-notices";

describe("確認済み厚労省一次資料", () => {
  it("告示276号の固定本文hash・公式URL・確認状態を保持する", () => {
    const notice = verifiedPrimaryNoticeArticles.find(
      ({ lawShort }) => lawShort === "厚労省告示276号",
    );
    expect(notice).toBeDefined();
    if (!notice) throw new Error("厚労省告示276号の一次資料がありません");
    expect(createHash("sha256").update(notice.text).digest("hex")).toBe(
      notice.sourceHash,
    );
    expect(notice.sourceUrl).toMatch(/^https:\/\/www\.mhlw\.go\.jp\//);
    expect(notice).toMatchObject({
      sourceKind: "mhlw-official-primary",
      verificationStatus: "primary-source-verified",
      humanReviewStatus: "not-reviewed",
    });
    expect(notice.text).toContain("封じ込め又は囲い込みを含む。");
    expect(notice.text).toContain("次項第三号の修了考査に合格した者");
    expect(notice.text).toMatch(/船舶石綿含有資材調査者/);
    expect(notice.text).toMatch(/工作物石綿事前調査者/);
  });

  it("墜落制止用器具の選定要件（厚労省リーフレット）の逐語本文hash・公式URLを保持する", () => {
    const leaflet = verifiedPrimaryNoticeArticles.find(
      ({ lawShort }) => lawShort === "墜落制止用器具リーフレット",
    );
    if (!leaflet) throw new Error("墜落制止用器具リーフレットがありません");
    expect(createHash("sha256").update(leaflet.text).digest("hex")).toBe(
      leaflet.sourceHash,
    );
    expect(leaflet.sourceUrl).toMatch(/^https:\/\/www\.mhlw\.go\.jp\//);
    expect(leaflet).toMatchObject({
      sourceKind: "mhlw-official-primary",
      verificationStatus: "primary-source-verified",
    });
    expect(leaflet.text).toContain("フルハーネス型を使用することが原則");
    expect(leaflet.text).toContain("（高さが6.75ｍ以下）は、胴ベルト型（一本つり）を使用することができます");
    expect(leaflet.text).toContain("一般的な建設作業の場合は５ｍを超える箇所");
  });
});
