import { ServerInsertedHTMLContext } from "next/navigation";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OPTIONAL_TRACKING_CONSENT_KEY } from "@/lib/analytics-privacy";
import { ADSENSE_ACCOUNT_META } from "@/lib/adsense-account";
import AdSenseScript from "./AdSenseScript";

function renderHead() {
  const callbacks: Array<() => ReactNode> = [];
  const clientMarkup = renderToStaticMarkup(
    <ServerInsertedHTMLContext.Provider value={(callback) => callbacks.push(callback)}>
      <AdSenseScript nonce="test-nonce" publisherId={ADSENSE_ACCOUNT_META} />
    </ServerInsertedHTMLContext.Provider>,
  );
  expect(clientMarkup).toBe("");
  expect(callbacks).toHaveLength(1);
  const firstFlush = callbacks[0]();
  expect(callbacks[0]()).toBeNull();
  const html = renderToStaticMarkup(
    <html>
      {/* eslint-disable-next-line @next/next/no-head-element -- Full HTML fixture for the initial document. */}
      <head>{firstFlush}</head>
      <body />
    </html>,
  );
  return new DOMParser().parseFromString(html, "text/html").head;
}

function runBootstrap(path = "/laws") {
  window.history.replaceState(null, "", path);
  window.eval(renderHead().querySelector("#adsense-bootstrap")!.textContent!);
}

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  delete document.documentElement.dataset.privacyOptOut;
  Reflect.deleteProperty(window, "adsbygoogle");
  Reflect.deleteProperty(navigator, "globalPrivacyControl");
  Reflect.deleteProperty(navigator, "doNotTrack");
  window.history.replaceState(null, "", "/");
});

describe("AdSense server HTML", () => {
  it("renders a single real async loader after the privacy initializer in the initial head", () => {
    const head = renderHead();
    const scripts = head.querySelectorAll("script");
    expect([...scripts].map((script) => script.id)).toEqual(["adsense-bootstrap", "adsense-init"]);
    for (const script of scripts) expect(script.nonce).toBe("test-nonce");
    expect(scripts[1].hasAttribute("async")).toBe(true);
    expect(scripts[1].crossOrigin).toBe("anonymous");
    expect(scripts[1].src).toBe(
      `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_ACCOUNT_META}`,
    );
  });

  it.each([null, "granted", "denied", "unknown"])("applies %s before the first request", (choice) => {
    if (choice) localStorage.setItem(OPTIONAL_TRACKING_CONSENT_KEY, choice);
    runBootstrap();
    expect(window.adsbygoogle).toBeDefined();
    expect(window.adsbygoogle?.pauseAdRequests).toBeUndefined();
    expect(window.adsbygoogle?.requestNonPersonalizedAds).toBe(
      choice === "denied" || choice === "unknown" ? 1 : undefined,
    );
  });

  it.each(["DNT", "GPC", "header", "storage"])("honors %s despite a prior grant", (signal) => {
    localStorage.setItem(OPTIONAL_TRACKING_CONSENT_KEY, "granted");
    if (signal === "storage") vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
    if (signal === "header") document.documentElement.dataset.privacyOptOut = "1";
    if (signal === "DNT") Object.defineProperty(navigator, "doNotTrack", { configurable: true, value: "1" });
    if (signal === "GPC") Object.defineProperty(navigator, "globalPrivacyControl", { configurable: true, value: true });
    runBootstrap();
    expect(window.adsbygoogle?.requestNonPersonalizedAds).toBe(1);
    expect(window.adsbygoogle?.pauseAdRequests).toBeUndefined();
  });

  it("pauses ad requests on sensitive URL fragments", () => {
    runBootstrap("/laws#access_token=test");
    expect(window.adsbygoogle?.pauseAdRequests).toBe(1);
  });
});
