import { NextRequest, NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import { z } from "zod";
import { getSignageLocationById, type SignageLocation } from "@/data/signage-locations";
import { officialAreaCandidateById } from "@/lib/area/official-area-resolver";
import { fetchWithTimeout } from "@/lib/external/fetch-with-timeout";
import { jmaWarningJsonUrl } from "@/lib/jma/jma-warning-codes";
import { jstDateTimeParts } from "@/lib/ky/zero-friction-types";
import { codeToOverview, hasExpectedTokyoMetadata } from "@/lib/weather/open-meteo-hourly";
import {
  parseAreaMap, resolveJmaSafetyArea, summarizeEarlyRisk, summarizeSafetyWarnings, summarizeStrongQuake,
} from "@/lib/risk/today-safety-data";
import type { SafetyDay, TodaySafetyData } from "@/lib/risk/today-safety-model";

const bosai = "https://www.jma.go.jp/bosai/";
const revalidateSeconds = 300;
let officialQueue: Promise<unknown> = Promise.resolve();
let lastOfficialStart = 0;

async function publicJson(url: string): Promise<unknown> {
  const response = await fetchWithTimeout(url, { headers: { Accept: "application/json" }, timeoutMs: 6_000 });
  if (!response.ok) throw new Error("Public weather source unavailable");
  return response.json() as Promise<unknown>;
}

function officialJson(url: string): Promise<unknown> {
  return unstable_cache(() => {
    const request = officialQueue.then(async () => {
      const delay = lastOfficialStart + 1_050 - Date.now();
      if (delay > 0) await new Promise<void>((resolve) => setTimeout(resolve, delay));
      lastOfficialStart = Date.now();
      return publicJson(url);
    });
    officialQueue = request.catch(() => {});
    return request;
  }, ["today-safety-jma-v1", url], { revalidate: revalidateSeconds })().catch(() => null);
}

const numbers = z.array(z.number());
const forecastSchema = z.object({
  timezone: z.string(), utc_offset_seconds: z.number(),
  daily: z.object({
    time: z.array(z.iso.date()).length(7),
    weather_code: numbers, temperature_2m_max: numbers, temperature_2m_min: numbers,
    precipitation_sum: numbers, wind_speed_10m_max: numbers,
    sunset: z.array(z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/u)),
  }),
});

function loadForecast(location: SignageLocation, date: string) {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude: String(location.latitude), longitude: String(location.longitude), timezone: "Asia/Tokyo",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max,sunset",
    forecast_days: "7", wind_speed_unit: "ms",
  }).toString();
  return unstable_cache(async () => {
    const result = forecastSchema.safeParse(await publicJson(url.toString()));
    if (!result.success || !hasExpectedTokyoMetadata(result.data)) throw new Error("Invalid forecast source");
    const daily = result.data.daily;
    if (daily.time[0] !== date
      || Object.values(daily).some((series) => series.length !== 7)
      || daily.sunset.some((sunset, index) => !sunset.startsWith(daily.time[index] + "T"))) {
      throw new Error("Forecast dates do not match");
    }
    const days: SafetyDay[] = daily.time.map((day, index) => ({
      date: day,
      overview: daily.weather_code[index] >= 80 && daily.weather_code[index] <= 82 ? "にわか雨" : codeToOverview(daily.weather_code[index]),
      high: daily.temperature_2m_max[index], low: daily.temperature_2m_min[index],
      wind: daily.wind_speed_10m_max[index], rain: daily.precipitation_sum[index],
      sunset: daily.sunset[index].slice(11),
    }));
    return { days, fetchedAt: new Date().toISOString() };
  }, ["today-safety-forecast-v1", location.id, date], { revalidate: revalidateSeconds })().catch(() => null);
}

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("area") ?? "";
  const location = getSignageLocationById(id);
  const scope = request.nextUrl.searchParams.get("scope") === "prefecture" ? "prefecture" : "municipality";
  const selection = officialAreaCandidateById(id, scope);
  if (!location || !selection) return NextResponse.json({ error: "地域を選んでください" }, { status: 400 });

  const now = new Date();
  const forecast = loadForecast(location, jstDateTimeParts(now).date);
  const map = parseAreaMap(await officialJson(bosai + "common/const/area.json"));
  const area = map && resolveJmaSafetyArea(map, {
    label: selection.label, prefectureIso: location.prefectureIso, jmaCityCode: location.jmaCityCode,
    municipality: selection.resolutionLevel === "municipality",
  });
  const warnings = area && Promise.all(area.offices.map((office) => officialJson(jmaWarningJsonUrl(office))));
  const early = area && officialJson(bosai + "probability/data/probability/r8/map.json");
  const quake = area && officialJson(bosai + "quake/data/list.json");
  const [forecastResult, warningReports, earlyReport, quakeList] = await Promise.all([forecast, warnings, early, quake]);
  const data: TodaySafetyData = {
    areaId: id,
    days: forecastResult?.days ?? null,
    forecastAt: forecastResult?.fetchedAt ?? null,
    warning: area && warningReports ? summarizeSafetyWarnings(warningReports, area, now) : null,
    early: area ? summarizeEarlyRisk(earlyReport, area, now) : null,
    quake: area ? summarizeStrongQuake(quakeList, area, now) : null,
    warningScope: area?.label ?? null,
    retrievedAt: new Date().toISOString(),
  };
  return NextResponse.json(data, { headers: { "Cache-Control": "public, max-age=60" } });
}
