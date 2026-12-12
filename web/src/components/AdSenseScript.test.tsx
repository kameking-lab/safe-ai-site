import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { OPTIONAL_TRACKING_CONSENT_EVENT, OPTIONAL_TRACKING_CONSENT_KEY } from "@/lib/analytics-privacy";
import { ADSENSE_ACCOUNT_META } from "@/lib/adsense-account";
import AdSenseScript from "./AdSenseScript";

function renderHead() {
  const html = renderToStaticMarkup(
    <html>
      {/* eslint-disable-next-line @next/next/no-head-element -- Full HTML fixture for the initial document. */}
      <head>
        <AdSenseScript nonce="test-nonce" publisherId={ADSENSE_ACCOUNT_META} />
      </head>
      <body />
    </html>,
  );
  return new DOMParser().parseFromString(html, "text/html").head;
}

function runBootstrap(path = "/laws") {
  window.history.replaceState(null, "", path);
  const script = renderHead().querySelector("script")!;
  vi.spyOn(document, "currentScript", "get").mockReturnValue(script);
  const listen = vi.spyOn(window, "addEventListener");
  window.eval(script.textContent!);
  return () => {
    for (const [type, handler] of listen.mock.calls) {
      if (type === OPTIONAL_TRACKING_CONSENT_EVENT) window.removeEventListener(type, handler);
    }
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  document.getElementById("adsense-init")?.remove();
  Reflect.deleteProperty(window, "adsbygoogle");
  Reflect.deleteProperty(navigator, "globalPrivacyControl");
  Reflect.deleteProperty(navigator, "doNotTrack");
  window.history.replaceState(null, "", "/");
});

describe("AdSense server HTML", () => {
  it("includes the code in the initial head without starting an external request", () => {
    const head = renderHead();
    expect(head.querySelector("script[src],link[rel=preload]")).toBeNull();
    const bootstrap = head.querySelector<HTMLScriptElement>("#adsense-bootstrap")!;
    expect(bootstrap.nonce).toBe("test-nonce");
    expect(bootstrap.dataset.src).toBe(
      `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_ACCOUNT_META}`,
    );
  });

  it.each([null, "denied", "unknown", "granted"])(
    "requires a stored grant and requests only non-personalized ads (initial choice %s)",
    (choice) => {
      if (choice) localStorage.setItem(OPTIONAL_TRACKING_CONSENT_KEY, choice);
      onTestFinished(runBootstrap());
      const grant = () => window.dispatchEvent(new CustomEvent(OPTIONAL_TRACKING_CONSENT_EVENT, { detail: "granted" }));
      grant();
      expect(document.querySelectorAll("#adsense-init")).toHaveLength(choice === "granted" ? 1 : 0);
      localStorage.setItem(OPTIONAL_TRACKING_CONSENT_KEY, "granted");
      grant();
      grant();
      const loaders = document.head.querySelectorAll<HTMLScriptElement>("script[src*=adsbygoogle]");
      expect(loaders).toHaveLength(1);
      expect(loaders[0].nonce).toBe("test-nonce");
      expect(loaders[0].async).toBe(true);
      expect(loaders[0].crossOrigin).toBe("anonymous");
      expect(window.adsbygoogle?.requestNonPersonalizedAds).toBe(1);
    },
  );

  it.each(["DNT", "GPC", "storage", "fragment", "query", "private"])(
    "never fetches the loader for %s despite prior consent", (signal) => {
      localStorage.setItem(OPTIONAL_TRACKING_CONSENT_KEY, "granted");
      if (signal === "storage") vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
      if (signal === "DNT") Object.defineProperty(navigator, "doNotTrack", { configurable: true, value: "1" });
      if (signal === "GPC") Object.defineProperty(navigator, "globalPrivacyControl", { configurable: true, value: true });
      const path = signal === "fragment" ? "/laws#access_token=test" :
        signal === "query" ? "/laws?tab=chat" : signal === "private" ? "/chatbot" : "/laws";
      onTestFinished(runBootstrap(path));
      expect(document.querySelector("script[src*=adsbygoogle]")).toBeNull();
      expect(window.adsbygoogle).toBeUndefined();
    },
  );
});
