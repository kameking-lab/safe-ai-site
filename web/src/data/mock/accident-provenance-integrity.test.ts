import { describe, expect, it } from "vitest";
import {
  getAccidentCasesDataset,
  getAccidentProvenanceCounts,
} from "./accident-cases";
import { getExcludedAccidentCounts } from "./excluded-accident-counts";
import { resolveAccidentProvenance } from "@/lib/accident-source";
import { realAccidentCases } from "./real-accident-cases";
import { realAccidentCases20242026 } from "./real-accident-cases-2024-2026";
import { realAccidentCases2025Preliminary } from "./real-accident-cases-2025-preliminary";
import { mockAccidentService } from "@/lib/services/accident-service";

const examples = [...realAccidentCases20242026, ...realAccidentCases2025Preliminary]
  .filter((item) => ["synthetic", "preliminary"].includes(resolveAccidentProvenance(item)));

describe("accident provenance integrity", () => {
  it("一次資料照合済み100620だけをmhlwとし、他の宣言はcuratedへ降格する", () => {
    const dataset = getAccidentCasesDataset();
    const counts = getAccidentProvenanceCounts();
    expect(dataset.map((accident) => accident.id)).toEqual(["mhlw-100620"]);
    expect(dataset[0].preventionPoints).toContainEqual(
      expect.stringMatching(/18歳未満.*組立て・解体・変更.*地上または床上で行う補助作業を除く/),
    );
    expect(counts).toEqual({ mhlw: 1, curated: 0, synthetic: 0, preliminary: 0 });
    expect(getExcludedAccidentCounts().curated).toBeGreaterThan(0);
  });

  it("No.100600の誤記を訂正し、公開許可のない候補を検索に含めない", async () => {
    const record = realAccidentCases.find((item) => item.id === "mhlw-100600");
    expect(record).toMatchObject({ type: "感電", severity: "死亡", occurredOn: "" });
    expect(record?.summary).toContain("かす取り");
    expect(JSON.stringify(record)).not.toContain("旋盤");
    const records = await mockAccidentService.getAllAccidentCases();
    expect(records.some((item) => item.id === record?.id)).toBe(false);
    expect(records.every((item) => resolveAccidentProvenance(item) === "mhlw")).toBe(true);
  });

  it("公開一覧・検索に想定例を含めず、除外件数は出典別に保つ", async () => {
    const excluded = getExcludedAccidentCounts();
    for (const kind of ["synthetic", "preliminary"] as const) {
      const records = examples.filter((item) => item.provenance === kind);
      expect(records.length).toBeGreaterThan(0);
      expect(excluded[kind]).toBe(records.length);
      expect(getAccidentProvenanceCounts()[kind]).toBe(0);
    }
    const records = await mockAccidentService.getAllAccidentCases();
    const exampleIds = new Set(examples.map((item) => item.id));
    expect(records.some((item) => exampleIds.has(item.id))).toBe(false);
    expect(await mockAccidentService.getAccidentCases()).toEqual({ ok: true, data: records });
  });

  it("synthetic/preliminaryレコードは公式機関を示すIDを使わない", () => {
    const misleading = examples.filter((accident) => /^mhlw[-_]/i.test(accident.id));
    expect(misleading.map((accident) => accident.id)).toEqual([]);
  });

  it("syntheticレコードは実在事故でないことを本文で明示する", () => {
    for (const accident of examples.filter(
      (entry) => resolveAccidentProvenance(entry) === "synthetic",
    )) {
      expect(`${accident.title} ${accident.summary}`).toMatch(
        /架空|仮想|実在する個別事故ではありません|合成/,
      );
    }
  });
});
