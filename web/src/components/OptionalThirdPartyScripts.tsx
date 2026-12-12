"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Analytics, { trackEvent } from "@/components/Analytics";
import { discardInquiryEvents, inquiryCtaEvent, queueInquiryEvent } from "@/lib/inquiry/analytics";
import {
  isAdEligibleUrl,
  hasPrivacySignalOptOut,
  isOptionalTrackingPath,
  isOptionalTrackingUrl,
  OPTIONAL_TRACKING_CONSENT_KEY,
  OPTIONAL_TRACKING_CONSENT_EVENT,
} from "@/lib/analytics-privacy";
import { removeGoogleOptionalCookies } from "@/lib/google-cookie-privacy";
import { consumeTransientChatNavigation } from "@/lib/transient-chat-navigation";
import { consumeTransientChemicalNavigation, isExactTransientChemicalUrl } from "@/lib/transient-chemical-navigation";

type Consent = "granted" | "denied" | null;

declare global {
  interface Window {
    adsbygoogle?: { requestNonPersonalizedAds: 0 | 1; pauseAdRequests?: 0 | 1 };
  }
}

// https://developers.google.com/tag-platform/security/guides/consent#change_user_consent_choices
// 2026-12-12 確認
function denyGoogleProcessing() {
  if (window.adsbygoogle) {
    window.adsbygoogle.pauseAdRequests = 1;
    window.adsbygoogle.requestNonPersonalizedAds = 1;
  }
  window.gtag?.("consent", "update", {
    analytics_storage: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  try {
    removeGoogleOptionalCookies();
  } catch {
    // Browsers may block document.cookie as well as localStorage.
  }
}

function adRuntimePresent(): boolean {
  return Boolean(
    document.querySelector('script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle"]'),
  );
}

function hasAdBootstrap(): boolean {
  return Boolean(document.getElementById("adsense-bootstrap"));
}

export function OptionalThirdPartyScripts({
  analyticsEnabled,
  adsEnabled,
  rumEnabled = false,
  nonce,
}: {
  analyticsEnabled: boolean;
  adsEnabled: boolean;
  rumEnabled?: boolean;
  nonce?: string;
}) {
  const pathname = usePathname();
  const [consent, setConsent] = useState<Consent>(null);
  const [editing, setEditing] = useState(false);
  const configured = analyticsEnabled || adsEnabled || rumEnabled;
  const committedTransientChatNavigationRef = useRef(false);
  const committedTransientChemicalNavigationRef = useRef(false);

  const applyConsent = useCallback((next: Consent, persisted = true) => {
    const granted = next === "granted" && !hasPrivacySignalOptOut();
    setConsent(next);
    if (!granted) {
      discardInquiryEvents();
      denyGoogleProcessing();
    }
    window.dispatchEvent(
      new CustomEvent(OPTIONAL_TRACKING_CONSENT_EVENT, { detail: granted ? "granted" : "denied" }),
    );
    // Removing a script element cannot stop an already running ad runtime.
    if (persisted && !granted && adRuntimePresent()) window.location.reload();
  }, []);

  useEffect(() => {
    if (!configured) return;
    // SSR初期描画はnullで固定し、hydration後のフレームで端末設定を同期する。
    function syncConsent() {
      let stored: string | null;
      try {
        stored = window.localStorage.getItem(OPTIONAL_TRACKING_CONSENT_KEY);
      } catch {
        stored = "denied";
      }
      applyConsent(stored === "granted" ? "granted" : stored === "denied" ? "denied" : null);
    }
    const frame = window.requestAnimationFrame(syncConsent);
    // A restored document can still have the previous choice in memory.
    const onRestore = (event: PageTransitionEvent) => {
      if (event.persisted) syncConsent();
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === OPTIONAL_TRACKING_CONSENT_KEY) syncConsent();
    };
    window.addEventListener("pageshow", onRestore);
    window.addEventListener("storage", onStorage);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("pageshow", onRestore);
      window.removeEventListener("storage", onStorage);
    };
  }, [configured, applyConsent]);

  // Googleタグ読込後のSPA遷移は、コンポーネントのunmountだけでは履歴計測を
  // 止められない。機微URLへの同一オリジン遷移をタグより先に捕捉し、consentを
  // deniedへ更新してからフルドキュメント遷移へ切り替える。
  useEffect(() => {
    if (!configured) return;
    const shouldIsolate = (value: string | URL | null | undefined) => {
      if (value == null) return false;
      try {
        const target = new URL(String(value), window.location.href);
        if (target.origin !== window.location.origin) return false;
        if (!isOptionalTrackingUrl(target)) return true;
        // A shared layout retains the initial document's head. Cross the
        // boundary in both directions so the proxy checks the destination.
        return adsEnabled && isAdEligibleUrl(target) !== hasAdBootstrap();
      } catch {
        return true;
      }
    };
    const isolate = (value: string | URL) => {
      const target = new URL(String(value), window.location.href);
      if (!isOptionalTrackingUrl(target) || adRuntimePresent()) denyGoogleProcessing();
      window.location.assign(target.href);
    };
    const isExactChatbotUrl = (value: string | URL | null | undefined) => {
      if (value == null) return false;
      try {
        const target = new URL(String(value), window.location.href);
        return (
          target.origin === window.location.origin &&
          target.pathname === "/chatbot" &&
          target.search === "" &&
          target.hash === ""
        );
      } catch {
        return false;
      }
    };
    const onClick = (event: MouseEvent) => {
      const element = event.target instanceof Element ? event.target : null;
      const anchor = element?.closest<HTMLAnchorElement>("a[href]");
      if (!anchor || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
        anchor.hasAttribute("download") ||
        (anchor.target && anchor.target.toLowerCase() !== "_self")) return;
      if (analyticsEnabled) {
        const item = inquiryCtaEvent(anchor.dataset.inquiryCategory, anchor.dataset.inquiryPosition);
        if (item && isOptionalTrackingUrl(window.location.href) && typeof window.gtag === "function") {
          trackEvent(item.event, { service: item.service, cta_position: item.position }, { omitReferrer: true });
        } else if (item) {
          queueInquiryEvent(item);
        }
      }
      if (!shouldIsolate(anchor.href)) return;
      if (
        anchor.hasAttribute("data-transient-chat-handoff") &&
        isExactChatbotUrl(anchor.href)
      ) {
        // Let React stage the question and emit the data-free authorization
        // event. Deny optional processing before any route transition.
        denyGoogleProcessing();
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      isolate(anchor.href);
    };
    document.addEventListener("click", onClick, true);

    const originalPushState = window.history.pushState.bind(window.history);
    const originalReplaceState = window.history.replaceState.bind(window.history);
    const guardedPushState: History["pushState"] = (data, unused, url) => {
      if (isExactTransientChemicalUrl(url) && consumeTransientChemicalNavigation()) {
        denyGoogleProcessing();
        committedTransientChemicalNavigationRef.current = true;
        originalPushState(data, unused, url);
        return;
      }
      if (
        isExactChatbotUrl(url) &&
        consumeTransientChatNavigation()
      ) {
        denyGoogleProcessing();
        committedTransientChatNavigationRef.current = true;
        originalPushState(data, unused, url);
        return;
      }
      if (shouldIsolate(url)) {
        isolate(url as string | URL);
        return;
      }
      originalPushState(data, unused, url);
    };
    const guardedReplaceState: History["replaceState"] = (data, unused, url) => {
      if (isExactTransientChemicalUrl(url) && consumeTransientChemicalNavigation()) {
        denyGoogleProcessing();
        committedTransientChemicalNavigationRef.current = true;
        originalReplaceState(data, unused, url);
        return;
      }
      if (
        isExactChatbotUrl(url) &&
        consumeTransientChatNavigation()
      ) {
        denyGoogleProcessing();
        committedTransientChatNavigationRef.current = true;
        originalReplaceState(data, unused, url);
        return;
      }
      if (shouldIsolate(url)) {
        isolate(url as string | URL);
        return;
      }
      originalReplaceState(data, unused, url);
    };
    window.history.pushState = guardedPushState;
    window.history.replaceState = guardedReplaceState;
    const onPopState = () => {
      if (shouldIsolate(window.location.href)) {
        denyGoogleProcessing();
        window.location.replace(window.location.href);
      }
    };
    window.addEventListener("popstate", onPopState, true);

    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPopState, true);
      if (window.history.pushState === guardedPushState) window.history.pushState = originalPushState;
      if (window.history.replaceState === guardedReplaceState) window.history.replaceState = originalReplaceState;
    };
  }, [configured, analyticsEnabled, adsEnabled]);

  useEffect(() => {
    if (!configured) return;
    // A navigation can finish while this lazy component is still loading.
    if (adsEnabled && isAdEligibleUrl(window.location.href) && !hasAdBootstrap()) {
      window.location.reload();
      return;
    }
    const adMustLeave = adsEnabled && adRuntimePresent() &&
      !isAdEligibleUrl(window.location.href);
    if (isOptionalTrackingUrl(window.location.href) && !adMustLeave) return;
    if (
      isExactTransientChemicalUrl(window.location.href) &&
      committedTransientChemicalNavigationRef.current
    ) {
      committedTransientChemicalNavigationRef.current = false;
      denyGoogleProcessing();
      return;
    }
    committedTransientChemicalNavigationRef.current = false;
    if (
      pathname === "/chatbot" &&
      committedTransientChatNavigationRef.current
    ) {
      committedTransientChatNavigationRef.current = false;
      denyGoogleProcessing();
      return;
    }
    committedTransientChatNavigationRef.current = false;
    const tagWasLoaded = Boolean(
      window.gtag ||
      document.querySelector('script[src*="googletagmanager.com"],script[src*="googlesyndication.com"]'),
    );
    denyGoogleProcessing();
    if (tagWasLoaded) window.location.reload();
  }, [configured, adsEnabled, pathname]);

  function choose(next: Exclude<Consent, null>) {
    let persisted = false;
    try {
      window.localStorage.setItem(OPTIONAL_TRACKING_CONSENT_KEY, next);
      persisted = true;
    } catch {
      // If a quota error left a stale grant, try to remove it before reload.
      next = "denied";
      try {
        window.localStorage.removeItem(OPTIONAL_TRACKING_CONSENT_KEY);
        persisted = true;
      } catch {
        // Keep this document paused when storage is inaccessible.
      }
    }
    applyConsent(next, persisted);
    setEditing(false);
  }

  if (!configured) return null;
  const trackingPath = isOptionalTrackingPath(pathname);
  const showChoice = consent === null || editing;
  const allowScripts = consent === "granted" &&
    !hasPrivacySignalOptOut() &&
    trackingPath &&
    (typeof window === "undefined" || isOptionalTrackingUrl(window.location.href));

  return (
    <>
      {allowScripts && analyticsEnabled ? <Analytics nonce={nonce} /> : null}
      {trackingPath && showChoice ? (
        <section
          aria-label="任意Cookieの設定"
          className="fixed inset-x-3 z-[100] mx-auto max-w-2xl rounded-xl border border-slate-300 bg-white p-4 shadow-xl [bottom:calc(var(--mobile-bottom-nav-h,0px)+env(safe-area-inset-bottom,0px)+12px)]"
        >
          <p className="text-sm font-bold text-slate-900">アクセス解析・広告の設定</p>
          <p className="mt-1 text-xs leading-5 text-slate-600">
            アクセス解析・匿名Web Vitals計測は許可後のみ行います。
            {adsEnabled ? "許可すると、一部の公開ページで非パーソナライズ広告をリクエストします。表示回数の制限や集計に Cookie が使われる場合があります。" : null}
            詳細は <a href="/privacy" className="underline">プライバシーポリシー</a> をご確認ください。
          </p>
          <div className="mt-3 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => choose("denied")}
              className="min-h-[44px] rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              拒否する
            </button>
            <button
              type="button"
              onClick={() => choose("granted")}
              className="min-h-[44px] rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
            >
              許可する
            </button>
          </div>
        </section>
      ) : trackingPath ? (
        <button
          type="button"
          data-cookie-settings-trigger
          onClick={() => setEditing(true)}
          className="fixed left-2 z-[90] min-h-[44px] rounded-lg border border-slate-300 bg-white/95 px-3 py-2 text-xs font-semibold text-slate-700 shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 [bottom:calc(var(--mobile-bottom-nav-h,0px)+env(safe-area-inset-bottom,0px)+12px)]"
        >
          Cookie設定
        </button>
      ) : null}
    </>
  );
}
