"use client";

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
})();`;

export default function AdSenseScript({ nonce, publisherId }: { nonce: string; publisherId: string }) {
  return (
    <>
      <script
        id="adsense-bootstrap"
        nonce={nonce}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: AD_PRIVACY_INIT }}
      />
      {/* An event handler prevents React from hoisting the async script above the privacy initializer. */}
      <script
        id="adsense-init"
        nonce={nonce}
        suppressHydrationWarning
        async
        crossOrigin="anonymous"
        src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${publisherId}`}
        onError={(event) => { event.currentTarget.dataset.loadFailed = "1"; }}
      />
    </>
  );
}
