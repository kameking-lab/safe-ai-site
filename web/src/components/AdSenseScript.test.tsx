import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OPTIONAL_TRACKING_CONSENT_KEY } from "@/lib/analytics-privacy";
import { ADSENSE_ACCOUNT_META } from "@/lib/adsense-account";
import AdSenseScript from "./AdSenseScript";

function renderHead() {
  const html = renderToStaticMarkup(
    <html>
      {/* eslint-disable-next-line @next/next/no-head-element -- Full HTML fixture for React script ordering. */}
      <head>
        <AdSenseScript nonce="test-nonce" publisherId={ADSENSE_ACCOUNT_META} />
      </head>
      <body />
    </html>,
  );
  return new DOMParser().parseFromString(html, "text/html").head;
}

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  Reflect.deleteProperty(window, "adsbygoogle");
  Reflect.deleteProperty(navigator, "globalPrivacyControl");
  Reflect.deleteProperty(navigator, "doNotTrack");
  window.history.replaceState(null, "", "/");
});

describe("AdSense server HTML", () => {
  it("keeps the nonce-bearing inline policy ahead of a single async loader", () => {
    const scripts = renderHead().querySelectorAll("script");
    expect(scripts).toHaveLength(2);
    const [policy, loader] = scripts;
    expect(policy.textContent).toContain("requestNonPersonalizedAds = 1");
    expect(policy.nonce).toBe("test-nonce");
    expect(loader.nonce).toBe(policy.nonce);
    expect(loader.hasAttribute("async")).toBe(true);
    expect(loader.crossOrigin).toBe("anonymous");
    expect(loader.src).toBe(
      `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_ACCOUNT_META}`,
    );
  });

  it.each([
    [null, 1],
    ["denied", 1],
    ["unknown", 1],
    ["granted", 0],
  ] as const)("applies stored choice %s before hydration", (choice, expected) => {
    if (choice) localStorage.setItem(OPTIONAL_TRACKING_CONSENT_KEY, choice);
    window.eval(renderHead().querySelector("script")!.textContent!);
    expect(window.adsbygoogle?.requestNonPersonalizedAds).toBe(expected);
    expect(window.adsbygoogle?.pauseAdRequests).toBeUndefined();
  });

  it("defaults to non-personalized requests when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
    window.eval(renderHead().querySelector("script")!.textContent!);
    expect(window.adsbygoogle?.requestNonPersonalizedAds).toBe(1);
  });

  it.each(["DNT", "GPC", "fragment"])("pauses requests for %s despite prior consent", (signal) => {
    localStorage.setItem(OPTIONAL_TRACKING_CONSENT_KEY, "granted");
    if (signal === "fragment") window.history.replaceState(null, "", "/laws#access_token=test");
    if (signal === "DNT") Object.defineProperty(navigator, "doNotTrack", { configurable: true, value: "1" });
    if (signal === "GPC") Object.defineProperty(navigator, "globalPrivacyControl", { configurable: true, value: true });
    window.eval(renderHead().querySelector("script")!.textContent!);
    expect(window.adsbygoogle?.requestNonPersonalizedAds).toBe(1);
    expect(window.adsbygoogle?.pauseAdRequests).toBe(1);
  });
});
