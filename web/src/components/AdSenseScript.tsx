"use client";

import { OPTIONAL_TRACKING_CONSENT_KEY, SENSITIVE_FRAGMENT } from "@/lib/analytics-privacy";

// Google AdSense ヘルプ（2026-12-12 確認）
// https://support.google.com/adsense/answer/9274516
// https://support.google.com/adsense/answer/7670312
// Fragments and browser-only privacy signals are invisible to the proxy.
// Set the default first so even an unavailable localStorage fails closed.
const AD_PRIVACY_INIT = `(function(){
  var ads = window.adsbygoogle = window.adsbygoogle || [];
  ads.requestNonPersonalizedAds = 1;
  if (${SENSITIVE_FRAGMENT}.test(location.hash) ||
      navigator.globalPrivacyControl === true || navigator.doNotTrack === "1" ||
      navigator.msDoNotTrack === "1" || window.doNotTrack === "1") {
    ads.pauseAdRequests = 1;
    return;
  }
  try {
    if (localStorage.getItem(${JSON.stringify(OPTIONAL_TRACKING_CONSENT_KEY)}) === "granted") {
      ads.requestNonPersonalizedAds = 0;
    }
  } catch {}
})();`;

// React hoists async scripts ahead of inline scripts unless a load/error
// handler is present. Render both tags in order in the initial server HTML.
// https://react.dev/reference/react-dom/components/script (2026-12-12)
export default function AdSenseScript({ nonce, publisherId }: { nonce: string; publisherId: string }) {
  return (
    <>
      <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: AD_PRIVACY_INIT }} />
      <script
        id="adsense-init"
        nonce={nonce}
        suppressHydrationWarning
        async
        crossOrigin="anonymous"
        src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${publisherId}`}
        onLoad={() => {}}
      />
    </>
  );
}
