import { describe, expect, it } from "vitest";
import { buildMlitContext, mlitToSource } from "@/lib/chatbot-route-shared";
import {
  MLIT_PDF_INDEX_TITLES,
  mlitResources,
  searchMlitResources,
  unavailableTrafficPlan,
} from "./mlit-resources";

describe("国交省・建災防の資料と掲載先", () => {
  it("各資料が別のリンクを持ち、掲載先ごとにページ名と所管が一つに決まる", () => {
    const destinations = mlitResources.map((r) => r.pdfUrl ?? r.sourceUrl);
    expect(new Set(destinations).size).toBe(destinations.length);
    for (const url of new Set(mlitResources.map((r) => r.sourceUrl))) {
      const group = mlitResources.filter((r) => r.sourceUrl === url);
      expect(new Set(group.map((r) => r.publisher)).size).toBe(1);
      expect(new Set(group.map((r) => r.bureau)).size).toBe(1);
      const names = group.filter((r) => !r.pdfUrl).map((r) => r.title);
      if (MLIT_PDF_INDEX_TITLES[url]) names.push(MLIT_PDF_INDEX_TITLES[url]);
      expect(names, url).toHaveLength(1);
    }
  });

  it("履歴だけのURLや別の資料を交通安全計画として引用しない", () => {
    expect(mlitResources.some((r) => r.sourceUrl === unavailableTrafficPlan.sourceUrl)).toBe(false);
    const plans = searchMlitResources("交通安全計画", mlitResources.length);
    expect(plans.map((r) => mlitToSource(r).url)).not.toContain(unavailableTrafficPlan.sourceUrl);
    expect(plans.map((r) => r.id)).not.toContain("mlit-vehicle-002");
    const [support] = searchMlitResources("事故防止対策支援推進事業");
    expect(mlitToSource(support).url).toMatch(/\/jikoboushi2\.html$/);
  });

  it("月単位の版や改訂日を公開日と混同しない", () => {
    const context = buildMlitContext(mlitResources);
    expect(context).toContain("第2版・2026年6月");
    expect(context).toContain("2026年1月改訂");
    expect(context).not.toContain("2026-01-01");
    expect(context).not.toContain("2025-03-28");
  });
});
