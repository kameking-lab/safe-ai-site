import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OptionalThirdPartyScripts } from "./OptionalThirdPartyScripts";
import { OPTIONAL_TRACKING_CONSENT_EVENT, OPTIONAL_TRACKING_CONSENT_KEY } from "@/lib/analytics-privacy";
import { ChatbotClientBridge } from "@/app/(main)/chatbot/ChatbotClientBridge";
import { TransientChatLink } from "./home-safety-cockpit/transient-chat-link";
import {
  TransientQueryBridgeProvider,
  useTransientQueryBridge,
} from "./home-safety-cockpit/transient-query-bridge";
import {
  __resetTransientChatNavigationForTests,
  consumeTransientChatNavigation,
} from "@/lib/transient-chat-navigation";

let currentPathname = "/laws";
const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => currentPathname,
  useRouter: () => router,
}));
vi.mock("@/components/Analytics", () => ({ default: () => <div data-testid="analytics-script" /> }));
vi.mock("@/components/chatbot-panel", () => ({
  ChatbotPanel: ({
    initialQuestion,
    onInitialQuestionConsumed,
  }: {
    initialQuestion?: string;
    onInitialQuestionConsumed: () => void;
  }) => (
    <section aria-label="chatbot destination">
      <output data-testid="destination-question">{initialQuestion ?? ""}</output>
      <button type="button" onClick={onInitialQuestionConsumed}>
        一時質問を消費
      </button>
    </section>
  ),
}));

beforeEach(() => {
  window.history.replaceState(null, "", "/laws");
  const bootstrap = document.createElement("script");
  bootstrap.id = "adsense-bootstrap";
  document.head.appendChild(bootstrap);
});

afterEach(() => {
  // Remove the navigation guards before resetting history for the next case.
  cleanup();
  document.getElementById("adsense-bootstrap")?.remove();
  currentPathname = "/laws";
  router.push.mockReset();
  __resetTransientChatNavigationForTests();
  window.history.replaceState(null, "", "/laws");
  localStorage.clear();
  sessionStorage.clear();
  delete document.body.dataset.pendingQuestion;
  Reflect.deleteProperty(window, "gtag");
  Reflect.deleteProperty(window, "adsbygoogle");
  for (const entry of document.cookie.split(";")) {
    const name = entry.split("=")[0]?.trim();
    if (name) document.cookie = `${name}=; Max-Age=0; Path=/`;
  }
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  Reflect.deleteProperty(window, "ga-disable-G-UNITTEST01");
  Reflect.deleteProperty(window.navigator, "globalPrivacyControl");
  Reflect.deleteProperty(window.navigator, "doNotTrack");
});

function PendingQuestionProbe() {
  const { peekChatQuestion } = useTransientQueryBridge();
  return (
    <button
      type="button"
      onClick={() => {
        document.body.dataset.pendingQuestion =
          peekChatQuestion()?.question ?? "";
      }}
    >
      一時質問を確認
    </button>
  );
}

describe("OptionalThirdPartyScripts consent lifecycle", () => {
  it.each(["granted", "denied"] as const)(
    "configured本番状態・consent=%sでも質問を一度だけmemory handoffし任意eventを送らない",
    async (consent) => {
      const question = "盤を開けてテスターを当てる場合の資格は？";
      const gtag = vi.fn();
      window.gtag = gtag;
      localStorage.setItem(OPTIONAL_TRACKING_CONSENT_KEY, consent);
      vi.stubGlobal("crypto", { randomUUID: () => "configured-handoff" });
      router.push.mockImplementation((href: string) => {
        currentPathname = href;
        window.history.pushState(null, "", href);
      });

      const view = render(
        <>
          <OptionalThirdPartyScripts
            analyticsEnabled
            adsEnabled
            rumEnabled
          />
          <TransientQueryBridgeProvider>
            <TransientChatLink question={question}>
              安衛法AIで確認
            </TransientChatLink>
            <PendingQuestionProbe />
          </TransientQueryBridgeProvider>
        </>,
      );

      fireEvent.click(screen.getByRole("link", { name: "安衛法AIで確認" }));
      view.rerender(
        <>
          <OptionalThirdPartyScripts
            analyticsEnabled
            adsEnabled
            rumEnabled
          />
          <TransientQueryBridgeProvider>
            <ChatbotClientBridge />
            <PendingQuestionProbe />
          </TransientQueryBridgeProvider>
        </>,
      );

      expect(router.push).toHaveBeenCalledWith("/chatbot");
      expect(window.location.pathname).toBe("/chatbot");
      expect(window.location.search).toBe("");
      expect(window.location.hash).toBe("");
      expect(screen.getByTestId("destination-question").textContent).toBe(
        question,
      );
      expect(consumeTransientChatNavigation()).toBe(false);
      fireEvent.click(screen.getByRole("button", { name: "一時質問を確認" }));
      expect(document.body.dataset.pendingQuestion).toBe(question);
      fireEvent.click(screen.getByRole("button", { name: "一時質問を消費" }));
      expect(screen.getByTestId("destination-question").textContent).toBe("");
      fireEvent.click(screen.getByRole("button", { name: "一時質問を確認" }));
      expect(document.body.dataset.pendingQuestion).toBe("");
      fireEvent.click(screen.getByRole("button", { name: "一時質問を消費" }));
      expect(JSON.stringify(window.history.state)).not.toContain(question);
      expect(
        [
          ...Array(localStorage.length).keys(),
          ...Array(sessionStorage.length).keys(),
        ]
          .map((_unused, index) =>
            index < localStorage.length
              ? localStorage.getItem(localStorage.key(index) ?? "")
              : sessionStorage.getItem(
                  sessionStorage.key(index - localStorage.length) ?? "",
                ),
          )
          .join(" "),
      ).not.toContain(question);
      expect(JSON.stringify(gtag.mock.calls)).not.toContain(question);
      expect(
        gtag.mock.calls.filter(([command]) => command === "event"),
      ).toEqual([]);
      expect(gtag).toHaveBeenCalledWith(
        "consent",
        "update",
        expect.objectContaining({ analytics_storage: "denied" }),
      );
    },
  );

  it("does not place Cookie controls over the chatbot composer", async () => {
    currentPathname = "/chatbot";
    render(<OptionalThirdPartyScripts analyticsEnabled adsEnabled rumEnabled />);

    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Cookie設定" })).toBeNull();
      expect(screen.queryByRole("region", { name: "任意Cookieの設定" })).toBeNull();
    });
    expect(screen.queryByTestId("analytics-script")).toBeNull();
    expect(document.querySelector("script[src*=adsbygoogle]")).toBeNull();
  });

  it("enables analytics and restores normal ads after a grant", async () => {
    localStorage.setItem(OPTIONAL_TRACKING_CONSENT_KEY, "denied");
    window.adsbygoogle = { requestNonPersonalizedAds: 1 };
    render(<OptionalThirdPartyScripts analyticsEnabled adsEnabled />);
    fireEvent.click(await screen.findByRole("button", { name: "Cookie設定" }));
    expect(screen.queryByTestId("analytics-script")).toBeNull();
    expect(document.querySelector("script[src*=adsbygoogle]")).toBeNull();

    fireEvent.click(await screen.findByRole("button", { name: "許可する" }));
    expect(await screen.findByTestId("analytics-script")).toBeTruthy();
    expect(window.adsbygoogle.requestNonPersonalizedAds).toBe(0);
    expect(document.querySelector("script[src*=adsbygoogle]")).toBeNull();
    expect(localStorage.getItem(OPTIONAL_TRACKING_CONSENT_KEY)).toBe("granted");
  });

  it("keeps analytics consent while excluding ads from an interactive print page", async () => {
    document.getElementById("adsense-bootstrap")?.remove();
    currentPathname = "/training/visual-ky/scaffold-fall/print";
    window.history.replaceState(null, "", currentPathname);
    localStorage.setItem(OPTIONAL_TRACKING_CONSENT_KEY, "granted");

    render(<OptionalThirdPartyScripts analyticsEnabled adsEnabled />);

    expect(await screen.findByTestId("analytics-script")).toBeTruthy();
    expect(document.querySelector("script[src*=adsbygoogle]")).toBeNull();
  });

  it("keeps normal ads on first visit without implicit measurement consent", async () => {
    window.adsbygoogle = {};
    render(<OptionalThirdPartyScripts analyticsEnabled adsEnabled />);
    fireEvent.click(await screen.findByRole("button", { name: "閉じる" }));
    expect(screen.getByRole("button", { name: "Cookie設定" })).toBeTruthy();
    expect(window.adsbygoogle).toEqual({});
    expect(localStorage.getItem(OPTIONAL_TRACKING_CONSENT_KEY)).toBeNull();
    expect(screen.queryByTestId("analytics-script")).toBeNull();
  });

  it("does not prompt alongside the European CMP but retains settings", async () => {
    render(<OptionalThirdPartyScripts analyticsEnabled adsEnabled showCookieNotice={false} />);
    const settings = await screen.findByRole("button", { name: "Cookie設定" });
    expect(screen.queryByRole("region", { name: "任意Cookieの設定" })).toBeNull();
    fireEvent.click(settings);
    expect(screen.getByRole("button", { name: "拒否する" })).toBeTruthy();
  });

  it("switches to non-personalized ads without pausing on initial rejection", async () => {
    window.adsbygoogle = {};
    render(<OptionalThirdPartyScripts analyticsEnabled adsEnabled />);
    fireEvent.click(await screen.findByRole("button", { name: "拒否する" }));
    expect(window.adsbygoogle.requestNonPersonalizedAds).toBe(1);
    expect(window.adsbygoogle.pauseAdRequests).toBeUndefined();
    expect(screen.queryByTestId("analytics-script")).toBeNull();
    expect(localStorage.getItem(OPTIONAL_TRACKING_CONSENT_KEY)).toBe("denied");
  });

  it.each(["denied", "removed", "clear", "restore"])(
    "propagates a withdrawal from another tab (%s) to all optional clients",
    async (change) => {
      localStorage.setItem(OPTIONAL_TRACKING_CONSENT_KEY, "granted");
      vi.stubEnv("NEXT_PUBLIC_GA_MEASUREMENT_ID", "G-UNITTEST01");
      window.adsbygoogle = { requestNonPersonalizedAds: 0 };
      const gtag = vi.fn();
      window.gtag = gtag;
      document.cookie = "_ga=host-only; Path=/";
      document.cookie = "portal_preference=keep; Path=/";
      sessionStorage.setItem("safe-ai:inquiry-events:v1", "[]");
      const onChange = vi.fn();
      render(<OptionalThirdPartyScripts analyticsEnabled adsEnabled rumEnabled />);
      await screen.findByTestId("analytics-script");
      window.addEventListener(OPTIONAL_TRACKING_CONSENT_EVENT, onChange);
      if (change === "clear") localStorage.clear();
      else if (change === "removed") localStorage.removeItem(OPTIONAL_TRACKING_CONSENT_KEY);
      else localStorage.setItem(OPTIONAL_TRACKING_CONSENT_KEY, "denied");
      if (change === "restore") fireEvent(window, new PageTransitionEvent("pageshow", { persisted: true }));
      else fireEvent(window, new StorageEvent("storage", {
        key: change === "clear" ? null : OPTIONAL_TRACKING_CONSENT_KEY,
      }));
      window.removeEventListener(OPTIONAL_TRACKING_CONSENT_EVENT, onChange);
      expect(Reflect.get(window, "ga-disable-G-UNITTEST01")).toBe(true);
      expect(window.adsbygoogle.requestNonPersonalizedAds).toBe(change === "removed" || change === "clear" ? 0 : 1);
      expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ detail: "denied" }));
      expect(window.adsbygoogle.pauseAdRequests).toBeUndefined();
      expect(screen.queryByTestId("analytics-script")).toBeNull();
      expect(gtag).toHaveBeenCalledWith("consent", "update", {
        analytics_storage: "denied",
      });
      expect(document.cookie).not.toContain("_ga=");
      expect(document.cookie).toContain("portal_preference=keep");
      expect(sessionStorage.getItem("safe-ai:inquiry-events:v1")).toBeNull();
    },
  );

  it.each([
    { ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true },
    { button: 1 }, { target: "_blank" }, { target: "other" }, { download: "" },
  ])("leaves native link actions alone (%j)", (action) => {
    const click = vi.fn((event: React.MouseEvent) => {
      expect(event.defaultPrevented).toBe(false);
      event.preventDefault();
    });
    const { target, download, ...options } = { target: undefined, download: undefined, ...action };
    render(<>
      <OptionalThirdPartyScripts analyticsEnabled adsEnabled />
      <a href="/privacy" target={target} download={download} onClick={click}>設定</a>
    </>);
    fireEvent.click(screen.getByRole("link", { name: "設定" }), options);
    expect(click).toHaveBeenCalledOnce();
  });

  it("withdraws consent, disables personalization and unmounts analytics", async () => {
    window.adsbygoogle = { requestNonPersonalizedAds: 0 };
    localStorage.setItem(OPTIONAL_TRACKING_CONSENT_KEY, "granted");
    const gtag = vi.fn();
    window.gtag = gtag;
    document.cookie = "_ga=host-only; Path=/";
    document.cookie = "_gid=host-only; Path=/";
    document.cookie = "portal_preference=keep; Path=/";
    render(<OptionalThirdPartyScripts analyticsEnabled adsEnabled />);
    await screen.findByTestId("analytics-script");

    fireEvent.click(screen.getByRole("button", { name: "Cookie設定" }));
    fireEvent.click(await screen.findByRole("button", { name: "拒否する" }));

    await waitFor(() => expect(screen.queryByTestId("analytics-script")).toBeNull());
    expect(document.querySelector("script[src*=adsbygoogle]")).toBeNull();
    expect(localStorage.getItem(OPTIONAL_TRACKING_CONSENT_KEY)).toBe("denied");
    expect(window.adsbygoogle.requestNonPersonalizedAds).toBe(1);
    expect(gtag).toHaveBeenCalledWith("consent", "update", expect.objectContaining({
      analytics_storage: "denied",
    }));
    expect(document.cookie).not.toContain("_ga=");
    expect(document.cookie).not.toContain("_gid=");
    expect(document.cookie).toContain("portal_preference=keep");
  });

  it.each([
    ["GPC", "globalPrivacyControl", true],
    ["DNT", "doNotTrack", "1"],
  ] as const)(
    "uses non-personalized ads and no analytics when %s overrides prior consent",
    async (_label, key, value) => {
      localStorage.setItem(OPTIONAL_TRACKING_CONSENT_KEY, "granted");
      window.adsbygoogle = {};
      Object.defineProperty(window.navigator, key, {
        configurable: true,
        value,
      });

      render(
        <OptionalThirdPartyScripts
          analyticsEnabled
          adsEnabled
          rumEnabled
        />,
      );

      await screen.findByRole("button", { name: "Cookie設定" });
      expect(window.adsbygoogle.requestNonPersonalizedAds).toBe(1);
      expect(screen.queryByTestId("analytics-script")).toBeNull();
      expect(document.querySelector("script[src*=adsbygoogle]")).toBeNull();
    },
  );
});
