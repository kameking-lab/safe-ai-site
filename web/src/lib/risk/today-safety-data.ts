import { z } from "zod";
import { jstDateTimeParts } from "@/lib/ky/zero-friction-types";
import { isActiveWarningStatus, levelFromWarningCode, maxLevelFromSelectedWarnings } from "@/lib/jma/parse-jma-warning";
import { municipalSafetyCodes } from "@/lib/jma/municipal-safety-codes";
import { jmaWarningName } from "@/lib/jma/warning-label";
import { jmaWarningJsonCodesForIso2 } from "@/lib/jma/jma-warning-codes";
import { parseJmaWarningResponse } from "@/lib/jma/jma-runtime-schema";

import type { EarlyRisk, StrongQuake, TodaySafetyData, WarningSummary } from "./today-safety-model";

const hour = 3_600_000;
const isoDateTime = z.iso.datetime({ offset: true });
const namedZone = z.object({ name: z.string(), parent: z.string() });
const areaMapSchema = z.object({
  offices: z.record(z.string(), namedZone),
  class10s: z.record(z.string(), namedZone),
  class15s: z.record(z.string(), namedZone),
  class20s: z.record(z.string(), namedZone),
});
export type JmaAreaMap = z.infer<typeof areaMapSchema>;

export function parseAreaMap(raw: unknown) {
  const result = areaMapSchema.safeParse(raw);
  return result.success ? result.data : null;
}

export type JmaSafetyArea = {
  offices: string[];
  /** 気象警報の二次細分区域 */
  cityCodes: string[];
  /** 地震情報の int[].city[] */
  quakeCityCodes: string[];
  districtCodes: string[];
  prefecture: string;
  label: string;
  municipality: boolean;
};

export function resolveJmaSafetyArea(
  map: JmaAreaMap,
  input: { label: string; prefectureIso: string; jmaCityCode?: string; municipality: boolean },
): JmaSafetyArea | null {
  const prefecture = input.prefectureIso.slice(3);
  const offices = jmaWarningJsonCodesForIso2(input.prefectureIso).filter((code) => map.offices[code]);
  const label = input.municipality ? input.label.split(" ").at(-1)! : input.label;
  const codes = input.municipality ? municipalSafetyCodes[`${prefecture}/${label}`] : undefined;
  const matchesCity = (code: string, name: string) => !input.municipality
    || codes?.warning.includes(code)
    || code === input.jmaCityCode
    || name === label
    || (label.endsWith("市") && name.startsWith(label) && /^(北部|南部|西部|東部|中部|中心部|沿岸部|山間部)$/u.test(name.slice(label.length)));
  const cities = Object.entries(map.class20s).flatMap(([code, city]) => {
    const district = map.class15s[city.parent]?.parent;
    const office = district && map.class10s[district]?.parent;
    return district && office && offices.includes(office) && matchesCity(code, city.name)
      ? [{ code, district, office }]
      : [];
  });
  if (!cities.length) return null;
  const cityCodes = cities.map((city) => city.code);
  return {
    offices: [...new Set(cities.map((city) => city.office))],
    cityCodes,
    quakeCityCodes: codes?.quake ?? cityCodes,
    districtCodes: [...new Set(cities.map((city) => city.district))],
    prefecture, label, municipality: input.municipality,
  };
}

const rainReport = z.array(z.object({
  reportDatetime: isoDateTime,
  warning: z.object({ class20Items: z.array(z.object({
    areaCode: z.string(), kinds: z.array(z.object({ code: z.string().optional(), status: z.string() })),
  })).optional() }),
}));

export function summarizeSafetyWarnings(rawReports: unknown[], area: JmaSafetyArea, now: Date): WarningSummary | null {
  const reports = rawReports.map((raw) => parseJmaWarningResponse(raw, now));
  if (!reports.length || reports.some((report) => !report)) return null;
  const rows = reports.flatMap((report) => report?.areaTypes?.flatMap((type) => type.areas ?? []) ?? []);
  if (!area.cityCodes.every((code) => rows.some((row) => row.code === code))) return null;
  const active = rows.filter((row) => area.cityCodes.includes(row.code ?? "")).flatMap((row) =>
    (row.warnings ?? []).flatMap((item) => item.code && item.status && isActiveWarningStatus(item.status) ? [{ code: item.code, status: item.status }] : []),
  );
  if (active.some(({ code }) => !levelFromWarningCode(code))) return null;
  const level = maxLevelFromSelectedWarnings(active);
  const reportAt = reports.map((report) => report?.reportDatetime ?? "").sort().at(-1);
  if (!reportAt) return null;
  const latestRainEnd = rawReports.flatMap((raw) => {
    const parsed = rainReport.safeParse(raw);
    return parsed.success ? parsed.data : [];
  }).filter((report) => {
    const age = now.getTime() - Date.parse(report.reportDatetime);
    return age >= 0 && age <= 24 * hour && report.warning.class20Items?.some((row) =>
      area.cityCodes.includes(row.areaCode) && row.kinds.some((kind) => kind.status === "解除" && ["03", "33", "43", "44"].includes(kind.code ?? "")),
    );
  }).map(({ reportDatetime }) => reportDatetime).sort().at(-1);
  return {
    level: level === "special" || level === "warning" ? "review" : level === "advisory" ? "caution" : "normal",
    names: [...new Set(active.map((item) => item.status.includes("警報から注意報")
      ? jmaWarningName(item.code).replace(/警報$/u, "注意報")
      : jmaWarningName(item.code)))],
    dry: active.some((item) => item.code === "21"),
    rainEndedAt: latestRainEnd ?? null,
    reportAt,
  };
}

const earlySchema = z.array(z.array(z.object({
  reportDatetime: isoDateTime,
  timeSeries: z.array(z.object({
    timeDefines: z.array(isoDateTime),
    areas: z.array(z.object({
      code: z.string(), properties: z.array(z.object({
        type: z.string(), probabilities: z.array(z.enum(["", "なし", "中", "高"])),
      })),
    })),
  })),
})));

export function summarizeEarlyRisk(raw: unknown, area: JmaSafetyArea, now: Date): TodaySafetyData["early"] {
  const parsed = earlySchema.safeParse(raw);
  if (!parsed.success) return null;
  const codes = new Set([...area.offices, ...area.districtCodes]);
  const today = jstDateTimeParts(now).date;
  const seen = new Map<string, EarlyRisk>();
  let reportAt = "";
  for (const report of parsed.data.flat()) {
    const age = now.getTime() - Date.parse(report.reportDatetime);
    if (age < -15 * 60_000 || age > 30 * hour) continue;
    for (const series of report.timeSeries) {
      for (const zone of series.areas) {
        if (!codes.has(zone.code)) continue;
        if (report.reportDatetime > reportAt) reportAt = report.reportDatetime;
        for (const property of zone.properties) {
          series.timeDefines.forEach((time, i) => {
            const date = time.slice(0, 10);
            const level = property.probabilities[i];
            if (date < today || (level !== "高" && level !== "中")) return;
            const type = property.type.replace(/の警報級の可能性$/u, "");
            const key = date + type;
            if (seen.get(key)?.level !== "高") seen.set(key, { date, type, level });
          });
        }
      }
    }
  }
  return reportAt ? { risks: [...seen.values()].sort((a, b) => a.date.localeCompare(b.date)), reportAt } : null;
}

const quakeSchema = z.array(z.object({
  at: isoDateTime.optional(), ift: z.string().optional(), eid: z.string(),
  int: z.array(z.object({ code: z.string(), maxi: z.string(), city: z.array(z.object({ code: z.string(), maxi: z.string() })).optional() })).optional(),
}));
const strongIntensity = new Set(["5-", "5+", "6-", "6+", "7"]);
const intensityText: Record<string, string> = { "5-": "5弱", "5+": "5強", "6-": "6弱", "6+": "6強", "7": "7" };

export function summarizeStrongQuake(raw: unknown, area: JmaSafetyArea, now: Date): TodaySafetyData["quake"] {
  const parsed = quakeSchema.safeParse(raw);
  if (!parsed.success) return null;
  let event: StrongQuake | null = null;
  const seen = new Set<string>();
  for (const item of parsed.data) {
    if (seen.has(item.eid) || (!item.int && item.ift !== "取消")) continue;
    seen.add(item.eid);
    if (!item.at || item.ift === "取消") continue;
    const age = now.getTime() - Date.parse(item.at);
    if (age < 0 || age > 24 * hour) continue;
    const local = item.int?.filter(({ code }) => code === area.prefecture).flatMap((entry) => area.municipality
      ? entry.city?.filter(({ code }) => area.quakeCityCodes.includes(code)).map(({ maxi }) => maxi) ?? []
      : [entry.maxi]) ?? [];
    const stronger = [...strongIntensity].reverse().find((intensity) => local.includes(intensity));
    if (stronger && (!event || item.at > event.occurredAt)) event = { occurredAt: item.at, intensity: intensityText[stronger] };
  }
  return { event, retrievedAt: now.toISOString() };
}
