import { describe, expect, it } from "vitest";
import substancesJson from "@/data/create-simple/substances.json";
import { assessCreateSimple } from "@/lib/create-simple/assess";
import { substanceFromOfficial, type OfficialSubstanceData } from "@/lib/create-simple/official";
import type { CsConditions } from "@/lib/create-simple/types";
import { chemicalRaHazardDrafts } from "./chemical-ra-handoff";
import { validateKyHandoffPayload } from "./handoff";

const data = substancesJson as unknown as OfficialSubstanceData;
const toluene = substanceFromOfficial(data.substances.find((r) => r[0] === "108-88-3")!, 1);
const conditions: CsConditions = {
  productType: 1,
  amountLevel: 3,
  spray: false,
  largeArea: false,
  ventilation: "B",
  controlVelocityConfirmed: false,
  workingHours: 1,
  frequencyType: "weekly",
  frequencyDays: 2,
  exposureVariation: "small",
  contactArea: 480,
  glove: "none",
  gloveTraining: "none",
  processTemperature: null,
  ignitionSourceRemoved: false,
  explosiveAtmospherePrevented: false,
  organicOrMetalNearby: true,
  airOrWaterContact: true,
};

describe("化学物質RA → KY用紙の危険の下書き", () => {
  const input = { conditions, components: [{ substance: toluene, contentPercent: 20 }] };
  const drafts = chemicalRaHazardDrafts(input, assessCreateSimple(input));

  it("物質名・含有率・判定レベルをそのまま書く", () => {
    expect(drafts.length).toBeGreaterThan(0);
    for (const d of drafts) expect(d.title).toContain("（20%）");
    expect(drafts.find((d) => d.id === "cra-physical")?.title).toMatch(/火が付く・爆発する（危険性 レベル4（大きい））/);
    expect(drafts.some((d) => d.title.includes("レベル1"))).toBe(false);
  });

  it("KYへの受け渡しの検査を通る", () => {
    const now = new Date();
    const parsed = validateKyHandoffPayload({
      version: 1,
      source: "chemical-ra",
      createdAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + 60_000).toISOString(),
      hazardDrafts: drafts,
    });
    expect(parsed?.hazardDrafts).toEqual(drafts);
  });
});
