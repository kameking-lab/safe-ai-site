const SAFE_QUERY_KEYS = new Set([
  "source",
  "area",
  "fromAccident",
  "accidentId",
  "accidentType",
  "workCategory",
  "scenario",
  "chemical",
  "cas",
  "preset",
  "template",
  "industry",
  "topic",
  "import",
]);

function safeQueryValue(value: string): boolean {
  return /^[a-z0-9][a-z0-9._:-]{0,79}$/u.test(value);
}

export function legacyKyTarget(params: Record<string, string | string[] | undefined>, mode?: "photo") {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (!SAFE_QUERY_KEYS.has(key)) continue;
    const first = typeof value === "string" ? value : value?.[0];
    if (first && safeQueryValue(first)) query.set(key, first);
  }
  if (mode) query.set("mode", mode);
  return query.size ? `/ky?${query}` : "/ky";
}
