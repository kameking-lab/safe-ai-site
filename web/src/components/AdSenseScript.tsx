"use client";

import { useServerInsertedHTML } from "next/navigation";
import { useRef } from "react";
import {
  OPTIONAL_TRACKING_CONSENT_KEY,
  SENSITIVE_FRAGMENT,
} from "@/lib/analytics-privacy";

// 2026-12-12 確認 https://support.google.com/adsense/answer/7670312?hl=ja
// The synchronous initializer must precede the async loader even on a cache hit.
// Leave the default to AdSense (including Google's certified European CMP).
const AD_PRIVACY_INIT = `(function() {
  var ads = window.adsbygoogle = window.adsbygoogle || [];
  var optOut = document.documentElement.dataset.privacyOptOut === "1" ||
    navigator.globalPrivacyControl === true || navigator.doNotTrack === "1" ||
    navigator.msDoNotTrack === "1" || window.doNotTrack === "1";
  try {
    var choice = localStorage.getItem(${JSON.stringify(OPTIONAL_TRACKING_CONSENT_KEY)});
    if (choice !== null && choice !== "granted") optOut = true;
  } catch { optOut = true; }
  if (optOut) ads.requestNonPersonalizedAds = 1;
  // Fragments are never available to the server.
  if (${SENSITIVE_FRAGMENT}.test(location.hash)) ads.pauseAdRequests = 1;

  function onLoaderSettled(event) {
    if (event.target.id !== "adsense-init") return;
    if (event.type === "error") event.target.dataset.loadFailed = "1";
    document.removeEventListener("error", onLoaderSettled, true);
    document.removeEventListener("load", onLoaderSettled, true);
  }
  document.addEventListener("error", onLoaderSettled, true);
  document.addEventListener("load", onLoaderSettled, true);
})();`;

export default function AdSenseScript({ nonce, publisherId }: { nonce: string; publisherId: string }) {
  // 初回の head にだけ出力し、hydration のやり直しでもタグを再作成しない。
  const inserted = useRef(false);
  useServerInsertedHTML(() => {
    if (inserted.current) return null;
    inserted.current = true;
    return (
      <>
        <script
          id="adsense-bootstrap"
          nonce={nonce}
          dangerouslySetInnerHTML={{ __html: AD_PRIVACY_INIT }}
        />
        {/* onError は SSR で async タグが先頭へ移動するのを防ぐ。失敗の検知は上の初期化時に登録する。 */}
        <script
          id="adsense-init"
          nonce={nonce}
          async
          crossOrigin="anonymous"
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${publisherId}`}
          onError={() => {}}
        />
      </>
    );
  });
  return null;
}
