import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, render, waitFor } from "@testing-library/react";
import { createElement, useEffect } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OPTIONAL_TRACKING_CONSENT_KEY } from "@/lib/analytics-privacy";
import { queueInquiryEvent, takeInquiryEvents } from "@/lib/inquiry/analytics";

vi.mock("next/navigation", () => ({ usePathname: () => window.location.pathname }));
vi.mock("next/script", () => ({
  default: function Script({ onReady }: { onReady?: () => void }) {
    useEffect(() => onReady?.(), [onReady]);
    return null;
  },
}));

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  Reflect.deleteProperty(window, "gtag");
  window.history.replaceState(null, "", "/");
  vi.unstubAllEnvs();
});

describe("Google Analytics consent boundary", () => {
  const source = readFileSync(
    resolve(process.cwd(), "src/components/Analytics.tsx"),
    "utf8",
  );

  it("初期状態をdeniedに固定し、初期化文字列からpage_viewを直接送らない", () => {
    expect(source).toContain(
      "gtag('consent','default',{'analytics_storage':'denied'",
    );
    expect(source).not.toContain(
      "gtag('consent','default',{'analytics_storage':'granted'",
    );
    expect(source).not.toContain(
      "gtag('consent','update',{'analytics_storage':'granted'",
    );
    expect(source).not.toMatch(
      /children[^]*gtag\('event','page_view'/,
    );
  });

  it("同意確認と機微URL除外を通ったPageviewTrackerだけが閲覧イベントを送る", () => {
    expect(source).toContain("hasOptionalTrackingConsent()");
    expect(source).toContain("window.gtag('consent', 'update'");
    expect(source).toContain("sanitizedAnalyticsLocation(window.location.href)");
    expect(source).toContain("<PageviewTracker ready={ready} />");
  });
});

describe("問い合わせのGA4イベント", () => {
  it("問い合わせ画面では保留し、次の計測対象ページで個人情報なしに1回送る", async () => {
    vi.stubEnv("NEXT_PUBLIC_GA_MEASUREMENT_ID", "G-UNITTEST01");
    const { default: Analytics } = await import("./Analytics");
    localStorage.setItem(OPTIONAL_TRACKING_CONSENT_KEY, "granted");
    const gtag = vi.fn();
    window.gtag = gtag;

    window.history.replaceState(null, "", "/contact?theme=internal-example");
    queueInquiryEvent({ event: "generate_lead", service: "training" });
    const onContact = render(createElement(Analytics));
    expect(gtag).not.toHaveBeenCalled();
    onContact.unmount();

    window.history.replaceState(null, "", "/services/training?ignored=private-value");
    const publicPage = render(createElement(Analytics));
    await waitFor(() => expect(gtag).toHaveBeenCalledWith(
      "event", "generate_lead", {
        service: "training",
        page_path: "/services/training",
        page_location: window.location.origin + "/services/training",
        page_referrer: "",
      },
    ));
    expect(JSON.stringify(gtag.mock.calls)).not.toMatch(/private-value|internal-example/);
    expect(takeInquiryEvents()).toEqual([]);
    publicPage.rerender(createElement(Analytics));
    expect(gtag.mock.calls.filter((call) => call[1] === "generate_lead")).toHaveLength(1);
  });
});
