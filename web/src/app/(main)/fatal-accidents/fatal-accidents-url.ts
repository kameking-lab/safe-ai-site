import type { SelectedFilters } from "./fatal-accidents-filter";

export function buildFatalAccidentsPageHref(
  selected: Pick<SelectedFilters, "industry" | "type" | "year"> & { q?: string },
  page: number,
  focus?: string,
): string {
  const params = new URLSearchParams();
  if (selected.industry) params.set("industry", selected.industry);
  if (selected.type) params.set("type", selected.type);
  if (selected.year) params.set("year", selected.year);
  // Preserve a keyword from a shared URL. New input is only submitted via POST.
  if (selected.q) params.set("q", selected.q);
  if (page > 1) params.set("page", String(page));
  if (focus) params.set("focus", focus);
  const query = params.toString();
  return query ? `/fatal-accidents?${query}` : "/fatal-accidents";
}
