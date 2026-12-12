import {
  AD_READING_PAGES,
  OPTIONAL_TRACKING_CONSENT_EVENT,
  OPTIONAL_TRACKING_CONSENT_KEY,
  SENSITIVE_FRAGMENT,
} from "@/lib/analytics-privacy";

// 2026-12-12 確認。所有確認には共通のメタタグと ads.txt を使う。
// https://support.google.com/adsense/answer/12169212?hl=ja
// https://support.google.com/adsense/answer/7670312?hl=ja
// https://support.google.com/adsense/answer/9007336?hl=ja
// Keep the loader in the initial head without fetching third-party code or
// allowing speculative preloads before consent. The proxy checks path and region.
const AD_PRIVACY_INIT = `(function(bootstrap) {
  function load() {
    if (document.getElementById("adsense-init") || location.search ||
        !${JSON.stringify([...AD_READING_PAGES])}.includes(location.pathname.replace(/\\/$/, "")) ||
        ${SENSITIVE_FRAGMENT}.test(location.hash) ||
        navigator.globalPrivacyControl === true || navigator.doNotTrack === "1" ||
        navigator.msDoNotTrack === "1" || window.doNotTrack === "1") return;
    try {
      if (localStorage.getItem(${JSON.stringify(OPTIONAL_TRACKING_CONSENT_KEY)}) !== "granted") return;
    } catch { return; }
    var ads = window.adsbygoogle = window.adsbygoogle || [];
    ads.requestNonPersonalizedAds = 1;
    var script = document.createElement("script");
    script.id = "adsense-init";
    script.nonce = bootstrap.nonce;
    script.async = true;
    script.crossOrigin = "anonymous";
    script.src = bootstrap.dataset.src;
    document.head.appendChild(script);
  }
  window.addEventListener(${JSON.stringify(OPTIONAL_TRACKING_CONSENT_EVENT)}, function(event) {
    if (event.detail === "granted") load();
  });
  load();
})(document.currentScript);`;

export default function AdSenseScript({ nonce, publisherId }: { nonce: string; publisherId: string }) {
  return (
    <script
      id="adsense-bootstrap"
      nonce={nonce}
      suppressHydrationWarning
      data-src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${publisherId}`}
      dangerouslySetInnerHTML={{ __html: AD_PRIVACY_INIT }}
    />
  );
}
