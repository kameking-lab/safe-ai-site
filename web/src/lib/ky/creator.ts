import { points, type PhotoHazard } from "./photo-ky";
import { suggestVerifiedHazards } from "./verified-suggestions";
import type { KyWeatherSnapshot } from "./zero-friction-types";

export type KyInputMode = "photo" | "text" | "voice" | null;
export const LAST_SAFETY_AREA_KEY = "safe-ai:coarse-area-id:v1";
export const LOCAL_KY_SCOPE = "local-ky";

const seriousTypes = /墜落|飛来|崩壊|感電|中毒|酸素欠乏|爆発|はさまれ|車両|溺れ/u;

export function rankKyPairs(hazards: PhotoHazard[]): PhotoHazard[] {
  return [...hazards].sort((a, b) =>
    (b.severity ?? 0) - (a.severity ?? 0)
    || (points(b.likelihood, b.severity) ?? 0) - (points(a.likelihood, a.severity) ?? 0),
  );
}

export function workKyPairs(work: string, weather: KyWeatherSnapshot | null): PhotoHazard[] {
  return suggestVerifiedHazards(work.trim().length < 4 ? `${work.trim()}の作業` : work.trim(), weather).flatMap((candidate) => {
    const measure = candidate.measures[0];
    if (!measure) return [];
    return [{
      hazard: candidate.title,
      measure: measure.text,
      likelihood: null,
      severity: seriousTypes.test(candidate.accidentType) ? 3 : 2,
      residualLikelihood: null,
      residualSeverity: null,
      origin: "added",
      inputSource: candidate.origin === "weather" ? "weather" : "text",
      reason: candidate.reason.replace(/^気象からの候補：/u, ""),
    }];
  });
}

export function mergeKyPairs(primary: PhotoHazard[], weather: PhotoHazard[]): PhotoHazard[] {
  return rankKyPairs([...primary, ...weather.filter((candidate) =>
    candidate.inputSource === "weather" && !primary.some((pair) => pair.hazard === candidate.hazard),
  )]);
}

export const kyInputSourceLabel = {
  photo: "写真から",
  text: "文章から",
  weather: "今日の天気から",
} as const;
