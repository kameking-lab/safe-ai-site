import type { KyLikertScale } from "./accident-similar";

export type PhotoHazard = {
  hazard: string;
  likelihood: KyLikertScale;
  severity: KyLikertScale;
  measure: string;
  residualLikelihood: KyLikertScale;
  residualSeverity: KyLikertScale;
};
export const score = (likelihood: KyLikertScale, severity: KyLikertScale) =>
  likelihood * severity;
export function shortText(value: unknown, limit = 30): value is string {
  return (
    typeof value === "string" && !!value.trim() && [...value].length <= limit
  );
}
function scale(value: unknown): value is KyLikertScale {
  return value === 1 || value === 2 || value === 3;
}
export function parseHazard(raw: unknown): PhotoHazard | null {
  if (!raw || typeof raw !== "object") return null;
  const {
    hazard,
    measure,
    likelihood,
    severity,
    residualLikelihood,
    residualSeverity,
  } = raw as Partial<PhotoHazard>;
  if (
    !shortText(hazard) ||
    !shortText(measure) ||
    !scale(likelihood) ||
    !scale(severity) ||
    !scale(residualLikelihood) ||
    !scale(residualSeverity) ||
    score(residualLikelihood, residualSeverity) > score(likelihood, severity)
  )
    return null;
  return {
    hazard: hazard.trim(),
    measure: measure.trim(),
    likelihood,
    severity,
    residualLikelihood,
    residualSeverity,
  };
}
export function parsePhotoAnalysis(raw: unknown) {
  if (!raw || typeof raw !== "object") return null;
  const { work, hazards } = raw as { work?: unknown; hazards?: unknown };
  if (!shortText(work) || !Array.isArray(hazards) || hazards.length > 7)
    return null;
  const unique = new Set<string>();
  const items = hazards
    .map(parseHazard)
    .filter((h): h is PhotoHazard => {
      if (!h || unique.has(h.hazard)) return false;
      unique.add(h.hazard);
      return true;
    })
    .sort(
      (a, b) =>
        score(b.likelihood, b.severity) - score(a.likelihood, a.severity),
    );
  return items.length >= 3 ? { work: work.trim(), hazards: items } : null;
}
export function togglePriority(selected: number[], index: number) {
  if (selected.includes(index))
    return selected.filter((value) => value !== index);
  return selected.length < 3 ? [...selected, index] : selected;
}
export type PhotoParticipant = {
  name: string;
  kind: "sign" | "face";
  image: string;
};
export type PhotoRecord = {
  id: string;
  areaId: string;
  areaLabel: string;
  workDate: string;
  weather: string;
  work: string;
  photo: string;
  items: PhotoHazard[];
  participants: PhotoParticipant[];
  createdAt: string;
};
export function expiresAt(createdAt: string) {
  const date = new Date(createdAt);
  date.setUTCFullYear(date.getUTCFullYear() + 3);
  return date.toISOString();
}
export const PHOTO_BYTES = 1_500_000;
