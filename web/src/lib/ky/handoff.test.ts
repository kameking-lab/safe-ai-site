import { beforeEach, describe, expect, it } from "vitest";
import {
  KY_HANDOFF_STORAGE_KEY,
  createKyHandoffPayload,
  parseKyHandoffFromLocation,
  readKyHandoff,
  safeKyHandoffHref,
  validateKyHandoffPayload,
  writeKyHandoff,
} from "./handoff";
import type { KyWeatherSnapshot } from "./zero-friction-types";

describe("privacy-preserving KY handoff", () => {
  beforeEach(() => window.sessionStorage.clear());

  it("puts only allowlisted enum/public IDs in the URL", () => {
    const href = safeKyHandoffHref({
      source: "accident",
      accidentId: "mhlw-123",
      accidentType: "fall",
      workCategory: "construction",
    });
    expect(href).toBe(
      "/ky/paper?source=accident&fromAccident=mhlw-123&accidentType=fall&workCategory=construction",
    );
    expect(href).not.toMatch(/title|summary|member|note|workDraft/u);
  });

  it("keeps work text and reviewed measure text only in one-shot module memory", () => {
    const rawWork = "密閉設備内でトルエンを洗浄に使用する";
    const payload = createKyHandoffPayload({
      source: "chemical-ra",
      chemicalId: "cas:108-88-3",
      cas: "108-88-3",
      workCategory: "chemical",
      workDraft: rawWork,
      hazardIds: ["chemical-exposure"],
      measureDrafts: [
        {
          id: "measure-reviewed-1",
          text: "局所排気を有効な位置で使用する",
          level: "engineering",
        },
      ],
    });
    expect(writeKyHandoff(payload)).toBe(true);
    expect(window.sessionStorage.getItem(KY_HANDOFF_STORAGE_KEY)).toBeNull();
    const href = safeKyHandoffHref({
      source: payload.source,
      chemicalId: payload.chemicalId,
      cas: payload.cas,
    });
    expect(href).not.toContain(encodeURIComponent(rawWork));
    expect(href).not.toContain(rawWork);
    const parsed = parseKyHandoffFromLocation("");
    expect(parsed?.workDraft).toBe(rawWork);
    expect(parsed?.label).toContain("GHS分類は一部収録です");
    expect(parsed?.label).toContain("未確認");
    expect(parsed?.measureDrafts[0]).toMatchObject({
      text: "局所排気を有効な位置で使用する",
      level: "engineering",
    });
    expect(parsed?.workCategory).toBe("chemical");
    expect(window.sessionStorage.getItem(KY_HANDOFF_STORAGE_KEY)).toBeNull();
    expect(parseKyHandoffFromLocation("")).toBeNull();
  });

  it("passes the photo work date and participant names once without reusing weather on another date", () => {
    const payload = createKyHandoffPayload({
      source: "photo-ky",
      areaId: "tokyo-shinjuku",
      workDate: "2025-10-09",
      participantNames: ["  見本 太郎  ", "見本 花子"],
    });
    expect(writeKyHandoff(payload)).toBe(true);
    expect(window.sessionStorage.getItem(KY_HANDOFF_STORAGE_KEY)).toBeNull();
    expect(parseKyHandoffFromLocation("?source=photo-ky")).toMatchObject({
      workDate: "2025-10-09",
      participantNames: ["見本 太郎", "見本 花子"],
      weather: null,
      weatherUnchecked: true,
    });
    expect(parseKyHandoffFromLocation("?source=photo-ky")).toBeNull();
  });

  it("accepts photo weather for the current JST work date only", () => {
    const now = new Date("2026-12-05T15:05:00Z");
    const weather: KyWeatherSnapshot = {
      areaId: "tokyo-shinjuku",
      areaLabel: "東京都 新宿区",
      resolutionLabel: "新宿区",
      weather: "晴れ",
      temperatureCelsius: 10,
      relativeHumidityPercent: null,
      windSpeedMs: null,
      precipitationMm: null,
      wbgtCelsius: null,
      wbgtKind: "unavailable",
      heatAlert: "unavailable",
      specialHeatAlert: "unavailable",
      warningStatus: "unavailable",
      warnings: [],
      targetAt: "2026-12-05T15:00:00Z",
      fetchedAt: now.toISOString(),
      wbgtTargetAt: null,
      wbgtRetrievedAt: null,
      providers: ["テスト用の気象データ"],
      availability: "degraded",
      stale: false,
      degraded: true,
      manuallyEditedFields: [],
    };
    const input = { source: "photo-ky" as const, areaId: weather.areaId, weather };
    const checkedWeather = (workDate: string) =>
      validateKyHandoffPayload(createKyHandoffPayload({ ...input, workDate }, now), now.getTime())?.weather;
    expect(checkedWeather("2026-12-06")).toEqual(weather);
    expect(checkedWeather("2026-12-05")).toBeNull();
    expect(checkedWeather("2026-12-07")).toBeNull();
  });

  it("keeps engineering-meeting work, hazards and measures out of the URL", () => {
    const payload = createKyHandoffPayload({
      source: "meeting",
      workDraft: "足場上で外壁パネルを取り付ける",
      hazardDrafts: [{ id: "meeting-hazard-1", title: "足場端部から墜落する" }],
      measureDrafts: [
        {
          id: "meeting-measure-1",
          text: "作業床と手すりを先行設置する",
          level: "engineering",
        },
      ],
    });
    expect(writeKyHandoff(payload)).toBe(true);
    expect(window.sessionStorage.getItem(KY_HANDOFF_STORAGE_KEY)).toBeNull();
    const href = safeKyHandoffHref({ source: "meeting" });
    expect(href).toBe("/ky/paper?source=meeting");
    expect(href).not.toMatch(/足場|墜落|手すり|payload/u);
    const parsed = parseKyHandoffFromLocation("");
    expect(parsed?.workDraft).toBe("足場上で外壁パネルを取り付ける");
    expect(parsed?.hazardDrafts[0]?.title).toBe("足場端部から墜落する");
    expect(parsed?.measureDrafts[0]?.text).toBe("作業床と手すりを先行設置する");
  });

  it("maps a reviewed Visual KYT public ID to candidates without confirmation", () => {
    const parsed = parseKyHandoffFromLocation(
      "?import=visual-kyt&scenario=vkyt-001",
    );
    expect(parsed?.hazardIds).toEqual(
      expect.arrayContaining(["fall-scaffold", "falling-object"]),
    );
    expect(parsed?.label).toMatch(/候補/u);
    expect(parsed).not.toHaveProperty("confirmedAt");
  });

  it("rejects raw accident text and incomplete accident context", () => {
    expect(
      parseKyHandoffFromLocation(
        "?fromAccident=%E4%BD%9C%E6%A5%AD%E8%80%85A&accidentType=raw-text&workCategory=construction",
      ),
    ).toBeNull();
    expect(parseKyHandoffFromLocation("?source=accident")).toBeNull();
    expect(
      parseKyHandoffFromLocation(
        "?source=accident&fromAccident=mhlw-123&accidentType=fall&workCategory=construction",
      ),
    ).toBeNull();
    expect(
      parseKyHandoffFromLocation(
        "?source=chemical-ra&chemical=cas%3A108-88-3&cas=108-88-3",
      ),
    ).toBeNull();
  });

  it("never reuses a same-source session for a different public ID", () => {
    expect(
      writeKyHandoff(
        createKyHandoffPayload({
          source: "visual-kyt",
          scenarioId: "vkyt-001",
          workDraft: "古い問題の作業",
          hazardDrafts: [{ id: "haz-old", title: "古い危険" }],
        }),
      ),
    ).toBe(true);
    const parsed = parseKyHandoffFromLocation(
      "?source=visual-kyt&scenario=vkyt-015",
    );
    expect(parsed?.sourceId).toBe("vkyt-015");
    expect(parsed?.workDraft).toBeNull();
    expect(parsed?.hazardDrafts).toEqual([]);
    expect(window.sessionStorage.getItem(KY_HANDOFF_STORAGE_KEY)).toBeNull();
  });

  it("does not accept an ambiguous/raw area as canonical", () => {
    const payload = createKyHandoffPayload({
      source: "heat",
      areaId: "中央区",
      hazardIds: ["heat-illness"],
    });
    const validated = validateKyHandoffPayload(payload);
    expect(validated?.areaId).toBeUndefined();
    expect(safeKyHandoffHref({ source: "heat", areaId: "中央区" })).toBe(
      "/ky/paper?source=heat",
    );
  });

  it("expires temporary handoff after 15 minutes", () => {
    const now = new Date("2026-08-01T00:00:00Z");
    const payload = createKyHandoffPayload(
      { source: "heat", areaId: "tokyo-shinjuku" },
      now,
    );
    expect(validateKyHandoffPayload(payload, now.getTime())).not.toBeNull();
    expect(
      validateKyHandoffPayload(payload, now.getTime() + 15 * 60_000 + 1),
    ).toBeNull();
  });

  it("removes expired session payload rather than silently reusing it", () => {
    window.sessionStorage.setItem(
      KY_HANDOFF_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        source: "heat",
        createdAt: "2020-01-01T00:00:00Z",
        expiresAt: "2020-01-01T00:15:00Z",
      }),
    );
    expect(readKyHandoff()).toBeNull();
    expect(window.sessionStorage.getItem(KY_HANDOFF_STORAGE_KEY)).toBeNull();
  });
});
