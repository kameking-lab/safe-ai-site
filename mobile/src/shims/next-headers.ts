/**
 * App static export only. The app has no request at build time, so shared web pages
 * that read cookies/headers (for example /risk's topic order cookie) render their
 * defaults, exactly as for a first visit without cookies.
 */
const emptyCookies = {
  get: (_name: string) => undefined,
  getAll: () => [] as { name: string; value: string }[],
  has: (_name: string) => false,
  toString: () => '',
};
export async function cookies() { return emptyCookies; }
export async function headers() { return new Headers(); }
export async function draftMode() { return { isEnabled: false, enable() {}, disable() {} }; }
