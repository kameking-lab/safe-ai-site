// false に戻すと再公開。ウェブの新規購入も停止。アプリの購入処理や既存会員の権利は維持する。
export const PUBLIC_COMMERCE_PAUSED = true;

export const COMMERCE_PATHS = [
  "/bcp",
  "/insurance",
  "/dpa",
  "/pricing",
  "/services/automation",
  "/services/training",
  "/automation-examples",
  "/contact/automation-email",
] as const;

export function isCommercePausedPath(href: string): boolean {
  if (!PUBLIC_COMMERCE_PAUSED) return false;
  const path = href.trim().split(/[?#]/, 1)[0];
  return COMMERCE_PATHS.some((base) => path === base || path.startsWith(base + "/"));
}

const PAID_NOTE_ARTICLES = new Set([
  "n838317f8153d",
  "nbd15c4e43c98",
  "n8fa962d280cd",
  "n45654cd0b84d",
  "n1f60da5385ea",
]);

export function isPaidExternalLink(href: string): boolean {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return false;
  }
  if (url.hostname === "coconala.com" || url.hostname.endsWith(".coconala.com")) return true;
  if (url.hostname === "note.com" && /^\/anzen_ai_jp\/*$/.test(url.pathname)) return true;
  const article = /^\/anzen_ai_jp\/n\/([^/]+)\/*$/.exec(url.pathname);
  return url.hostname === "note.com" && !!article && PAID_NOTE_ARTICLES.has(article[1]);
}
