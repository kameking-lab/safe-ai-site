import { describe, it, expect } from "vitest";
import {
  assess,
  calculateWBGT,
  determineRiskLevel,
  estimateWetBulb,
  getRecommendations,
} from "@/lib/wbgt-engine";

describe("estimateWetBulb (Stull 2011)", () => {
  it("evaluates the approximation at 25 °C and 50% humidity", () => {
    const tnwb = estimateWetBulb(25, 50);
    expect(tnwb).toBeCloseTo(17.998, 3);
  });

  it("approaches air temperature as humidity nears 100 %", () => {
    const t = 30;
    const tnwb = estimateWetBulb(t, 99);
    expect(Math.abs(tnwb - t)).toBeLessThan(0.5);
  });

  it.each([
    [25, -5], [25, 120], [25, 4.9], [25, 100], [25, NaN],
    [-10, 5], [9.9, 5], [50.1, 50], [NaN, 50], [Infinity, 50],
  ])("rejects unsupported inputs %s °C, %s%%", (airTempC, humidity) => {
    expect(() => estimateWetBulb(airTempC, humidity)).toThrow(RangeError);
  });

  it.each([[10, 5], [50, 99]])("accepts the limits %s °C, %s%%", (airTempC, humidity) => {
    expect(Number.isFinite(estimateWetBulb(airTempC, humidity))).toBe(true);
  });
});

describe("calculateWBGT", () => {
  const base = { airTempC: 25, humidity: 50, globeTempC: 35, hasSolarLoad: true };

  it.each([
    [true, "with-solar-load", 22.1],
    [false, "without-solar-load", 23.1],
  ] as const)("日射の有無（%s）で黒球温度と気温の重みを切り替える", (hasSolarLoad, formula, wbgt) => {
    expect(calculateWBGT({ ...base, hasSolarLoad })).toEqual({
      formula, wetBulbC: 18, globeTempUsedC: 35, wbgt,
    });
  });

  it.each([true, false])("日射の有無（%s）にかかわらず黒球温度を補完しない", (hasSolarLoad) => {
    for (const globeTempC of [NaN, Infinity]) {
      expect(() => calculateWBGT({ ...base, hasSolarLoad, globeTempC })).toThrow(RangeError);
    }
  });

  it("rejects temperatures outside the approximation range", () => {
    expect(() => calculateWBGT({ ...base, airTempC: -50 })).toThrow(RangeError);
  });
});

describe("determineRiskLevel", () => {
  it("classifies WBGT 32 with heavy work as danger", () => {
    const r = determineRiskLevel(32, "heavy", "acclimatized");
    expect(r.level).toBe("danger");
    expect(r.label).toBe("危険");
  });

  it("classifies WBGT 24 with moderate work as caution", () => {
    const r = determineRiskLevel(24, "moderate", "acclimatized");
    expect(r.level).toBe("caution");
  });

  it("downshifts thresholds for non-acclimatized workers", () => {
    // WBGT 23 + moderate: acclimatized [22,25,28,31] -> caution,
    // non-acclimatized [20,23,26,29] -> warning.
    const acc = determineRiskLevel(23, "moderate", "acclimatized");
    const nonAcc = determineRiskLevel(23, "moderate", "non-acclimatized");
    const order = ["safe", "caution", "warning", "severe-warning", "danger"];
    expect(order.indexOf(nonAcc.level)).toBeGreaterThan(order.indexOf(acc.level));
  });

  it("returns safe below the lowest threshold", () => {
    const r = determineRiskLevel(15, "light", "acclimatized");
    expect(r.level).toBe("safe");
  });
});

describe("getRecommendations", () => {
  it("requires work suspension at the danger level", () => {
    const rec = getRecommendations("danger", "heavy");
    expect(rec.suspendWork).toBe(true);
    expect(rec.fluidIntakeMlPerHour).toMatch(/1000/);
  });

  it("provides ratio guidance even at safe level", () => {
    const rec = getRecommendations("safe", "light");
    expect(rec.suspendWork).toBe(false);
    expect(rec.coolingMeasures.length).toBeGreaterThan(0);
  });

  it("tightens work/rest ratio for heavy work at warning", () => {
    const heavy = getRecommendations("warning", "heavy");
    const light = getRecommendations("warning", "light");
    expect(heavy.workRestRatio).not.toBe(light.workRestRatio);
  });
});

describe("assess", () => {
  it("returns a combined assessment for a hot outdoor construction site", () => {
    const result = assess(
      {
        airTempC: 34,
        humidity: 80,
        globeTempC: 45,
        hasSolarLoad: true,
      },
      "heavy",
      "acclimatized",
    );
    expect(result.wbgt.wbgt).toBeGreaterThan(28);
    expect(["severe-warning", "danger"]).toContain(result.risk.level);
    expect(result.recommendation.coolingMeasures.length).toBeGreaterThan(0);
  });

  it("handles moderate work without solar load", () => {
    const result = assess(
      { airTempC: 28, humidity: 70, hasSolarLoad: false, globeTempC: 29 },
      "moderate",
      "non-acclimatized",
    );
    expect(result.wbgt.formula).toBe("without-solar-load");
    expect(result.risk.label).toBeDefined();
  });
});
