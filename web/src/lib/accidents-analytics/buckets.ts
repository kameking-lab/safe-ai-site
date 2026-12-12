/** 原票は保持し、画面の絞り込み・集計だけで同じ人数帯を揃える。 */
export function normalizeWorkplaceSize(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  const match = trimmed.match(/^(\d+)\s*[~～〜-]\s*(\d+)\s*(?:人)?$/u);
  return match ? `${Number(match[1])}～${Number(match[2])}人` : trimmed;
}

/** 1時間刻み・2時間刻みが混在する原票時刻を、0～2 … 22～24へ統一する。 */
export function normalizeOccurrenceTimeBucket(
  value: string | null | undefined,
): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  const match = trimmed.match(/^(\d{1,2})\s*[~～〜-]\s*(\d{1,2})$/);
  if (!match) return trimmed;
  const start = Number(match[1]);
  if (!Number.isInteger(start) || start < 0 || start >= 24) return trimmed;
  const bucketStart = Math.floor(start / 2) * 2;
  return `${bucketStart}～${bucketStart + 2}`;
}
