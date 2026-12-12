import { EQUIPMENT_CATALOG_QUARANTINED } from "@/lib/equipment-catalog-quarantine";
import { isPublicRouteAvailable } from "@/lib/public-content-policy";

export function relatedPath(href: string): string | undefined {
  if (!href.startsWith("/") || href.startsWith("//") || href.includes("\\")) return;
  const path = href.split(/[?#]/, 1)[0].replace(/\/+$/, "") || "/";
  if (EQUIPMENT_CATALOG_QUARANTINED && (path === "/equipment-finder" || path.startsWith("/equipment/"))) return;
  return isPublicRouteAvailable(path) ? path : undefined;
}

/** Keep the first recommendation for each destination, preserving relevance order. */
export function publicRelatedLinks<T extends { href: string }>(items: T[], currentPath?: string) {
  const seen = new Set<string>();
  return items.filter(({ href }) => {
    const path = relatedPath(href);
    if (!path || path === currentPath || seen.has(href)) return false;
    seen.add(href);
    return true;
  });
}
