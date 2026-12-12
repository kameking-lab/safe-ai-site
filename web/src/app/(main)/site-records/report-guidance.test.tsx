import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import IncidentPage, { metadata as incidentMetadata } from "./incident-report/page";
import PatrolPage, { metadata as patrolMetadata } from "./patrol/page";

describe("現場の安全記録キットの法令案内", () => {
  it("衛生管理者の選任と定期巡視の根拠を分け、本文と共有文から誤記を除く", () => {
    const html = renderToStaticMarkup(<PatrolPage />);
    expect(html).toContain("労働安全衛生法第12条");
    expect(html).toContain("労働安全衛生規則第11条");
    expect(html).toContain("少なくとも毎週1回");
    expect(html).toContain("https://www.mhlw.go.jp/content/11201250/001001488.pdf#page=38");
    expect(html + JSON.stringify(patrolMetadata)).not.toMatch(/安衛法13条|安衛則6条/);
  });

  it("死傷病報告の下書きは報告区分を表示し、現行の申請案内へリンクする", () => {
    const html = renderToStaticMarkup(<IncidentPage />);
    expect(html).toContain("原則として電子申請");
    expect(html).toContain("denshishinsei_00002.html");
    expect(html).toContain("死亡または休業4日以上");
    expect(html).toContain("休業4日未満");
    expect(html + JSON.stringify(incidentMetadata)).not.toMatch(/様式第?2[34]/);
  });
});
