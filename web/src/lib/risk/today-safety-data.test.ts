import { describe, expect, it } from "vitest";
import {
  resolveJmaSafetyArea, summarizeEarlyRisk, summarizeSafetyWarnings, summarizeStrongQuake, type JmaAreaMap,
} from "./today-safety-data";
import { heatSeason } from "./today-safety-model";
import { todayBriefingTopics } from "./today-briefing";

// 日時・震度は境界条件を試す合成値。区域コードと配信形式は気象庁で確認（2026-12-12）。
// https://xml.kishou.go.jp/jmaxml_20261210_Code.zip
// https://www.jma.go.jp/bosai/quake/data/list.json
// https://www.jma.go.jp/bosai/probability/data/probability/r8/map.json
const now = new Date("2026-12-06T11:00:00Z");
const issued = "2026-12-06T17:00:00+09:00";
const map: JmaAreaMap = {
  offices: { "140000": { name: "神奈川県", parent: "010300" } },
  class10s: { "140010": { name: "東部", parent: "140000" } },
  class15s: { "140011": { name: "横浜・川崎", parent: "140010" } },
  class20s: {
    "1410011": { name: "横浜市北部", parent: "140011" },
    "1410012": { name: "横浜市南部", parent: "140011" },
    "1413000": { name: "川崎市", parent: "140011" },
  },
};
const area = resolveJmaSafetyArea(map, { label: "神奈川県 横浜市", prefectureIso: "JP-14", municipality: true })!;
const kinds = (areaCode: string, code: string, status: string) => ({ areaCode, kinds: [{ code, status }] });

describe("今日の安全の気象庁データ", () => {
  it("横浜市の細分区域をともに見て、他市の警報を除く", () => {
    expect(area.cityCodes).toEqual(["1410011", "1410012"]);
    const report = {
      controlDatetime: "2026-12-06T08:00:10Z", reportDatetime: issued,
      publishingOffice: "横浜地方気象台", dataTypeCode: "VPWW58",
      warning: { class20Items: [
        kinds("1410011", "21", "継続"), kinds("1410012", "03", "解除"), kinds("1413000", "05", "発表"),
      ] },
    };
    expect(summarizeSafetyWarnings([[report]], area, now)).toEqual({
      level: "caution", names: ["乾燥注意報"], dry: true, rainEndedAt: issued, reportAt: issued,
    });
    expect(summarizeSafetyWarnings([[{ ...report, warning: { class20Items: [kinds("1410011", "21", "継続")] } }]], area, now)).toBeNull();
    expect(summarizeSafetyWarnings([null], area, now)).toBeNull();
    expect(summarizeSafetyWarnings([[{ ...report, warning: { class20Items: [
      kinds("1410011", "99", "継続"), kinds("1410012", "03", "解除"),
    ] } }]], area, now)).toBeNull();
  });

  it("早期注意情報の中・高だけを対象区域のJST日付にまとめる", () => {
    const series = {
      reportDatetime: issued,
      timeSeries: [{ timeDefines: ["2026-12-07T18:00:00+09:00", "2026-12-07T21:00:00+09:00"], areas: [
        { code: "140010", properties: [{ type: "大雨の警報級の可能性", probabilities: ["中", "高"] }] },
        { code: "140020", properties: [{ type: "風の警報級の可能性", probabilities: ["高", "高"] }] },
      ] }],
    };
    expect(summarizeEarlyRisk([[series]], area, now)).toEqual({
      risks: [{ date: "2026-12-07", type: "大雨", level: "高" }], reportAt: issued,
    });
    expect(summarizeEarlyRisk([[series]], area, new Date("2026-12-09T00:00:00Z"))).toBeNull();
  });

  it("震源名や県内の最大震度で現場の強い揺れを代用しない", () => {
    const quake = { eid: "test", at: issued, ift: "発表", int: [{ code: "14", maxi: "6-", city: [
      { code: "1410100", maxi: "4" }, { code: "1413100", maxi: "6-" },
    ] }] };
    expect(summarizeStrongQuake([quake], area, now)?.event).toBeNull();
    const local = { ...quake, int: [{ code: "14", maxi: "6-", city: [{ code: "1410400", maxi: "5+" }] }] };
    expect(summarizeStrongQuake([local], area, now)?.event).toEqual({ occurredAt: issued, intensity: "5強" });
    expect(summarizeStrongQuake([{ eid: "test", ift: "取消" }, local], area, now)?.event).toBeNull();
  });

  it("冬は熱中症の季節表示を外し、公式の運動期間だけ案内する", () => {
    expect(heatSeason("2026-12-06")).toBe(false);
    expect(heatSeason("2026-10-21")).toBe(true);
    const news = { status: "unavailable", checkedAt: issued, items: [], sourceLabel: "", sourceUrl: "", message: "" } as const;
    expect(todayBriefingTopics("2026-12-06", { ...news, items: [] }).map(({ detail }) => detail))
      .toContain("12/1〜1/15");
    expect(todayBriefingTopics("2027-01-16", { ...news, items: [] }).map(({ id }) => id))
      .not.toContain("winter-campaign-2026");
  });
});

describe("現場リスクの対象区域と有効期間", () => {
  it("未登録の市を県全域に広げない", () => {
    expect(resolveJmaSafetyArea(map, {
      label: "神奈川県 未登録市", prefectureIso: "JP-14", municipality: true,
    })).toBeNull();
  });

  it("県を選んだ場合は全市を含め、重複する予報区をまとめる", () => {
    expect(resolveJmaSafetyArea(map, {
      label: "神奈川県", prefectureIso: "JP-14", municipality: false,
    })).toMatchObject({
      offices: ["140000"], districtCodes: ["140010"],
      cityCodes: ["1410011", "1410012", "1413000"],
    });
  });

  it("対象区域の情報なしと、対象区域で警報級の可能性なしを区別する", () => {
    const forecast = (code: string) => [[{
      reportDatetime: issued,
      timeSeries: [{
        timeDefines: [issued],
        areas: [{ code, properties: [{ type: "大雨の警報級の可能性", probabilities: [""] }] }],
      }],
    }]];
    expect(summarizeEarlyRisk(forecast("140020"), area, now)).toBeNull();
    expect(summarizeEarlyRisk(forecast("140010"), area, now)).toEqual({ reportAt: issued, risks: [] });
  });

  it("日本時間の前日を除外し、同日の後続の中で高を上書きしない", () => {
    const report = {
      reportDatetime: issued,
      timeSeries: [{
        timeDefines: ["2026-12-06T23:00:00+09:00", "2026-12-07T00:00:00+09:00", "2026-12-07T03:00:00+09:00"],
        areas: [{ code: "140010", properties: [{ type: "大雨", probabilities: ["中", "高", "中"] }] }],
      }],
    };
    expect(summarizeEarlyRisk([[report]], area, new Date("2026-12-06T15:00:00Z"))?.risks)
      .toEqual([{ date: "2026-12-07", type: "大雨", level: "高" }]);
  });

  const quake = (at: string) => ({
    at, eid: at,
    int: [{ code: "14", maxi: "7", city: [
      { code: "1410100", maxi: "5-" }, { code: "1410400", maxi: "6+" }, { code: "1413100", maxi: "7" },
    ] }],
  });

  it("24時間ちょうどの地震を含め、対象市の各区の最大震度を採用する", () => {
    const at = "2026-12-05T11:00:00Z";
    expect(summarizeStrongQuake([quake(at)], area, now)?.event).toEqual({ occurredAt: at, intensity: "6強" });
  });

  it("気象警報が市単位の川崎市でも区の震度を拾い、県選択時だけ県の最大震度を使う", () => {
    const input = { label: "神奈川県 川崎市", prefectureIso: "JP-14", municipality: true };
    const city = resolveJmaSafetyArea(map, input)!;
    const prefecture = resolveJmaSafetyArea(map, { ...input, label: "神奈川県", municipality: false })!;
    expect(summarizeStrongQuake([quake(issued)], city, now)?.event?.intensity).toBe("7");
    const prefectureOnly = { eid: "test", at: issued, int: [{ code: "14", maxi: "7" }] };
    expect(summarizeStrongQuake([prefectureOnly], city, now)?.event).toBeNull();
    expect(summarizeStrongQuake([prefectureOnly], prefecture, now)?.event?.intensity).toBe("7");
  });

  it("24時間を超えた地震と未来の地震は表示しない", () => {
    expect(summarizeStrongQuake([
      quake("2026-12-05T10:59:59Z"), quake("2026-12-06T11:00:01Z"),
    ], area, now)?.event).toBeNull();
  });

  it("形式不正の地震一覧を該当なしと取り違えない", () => {
    expect(summarizeStrongQuake([quake("不明")], area, now)).toBeNull();
    expect(summarizeStrongQuake([], area, now)).toEqual({ event: null, retrievedAt: now.toISOString() });
  });
});
