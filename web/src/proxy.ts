// Next.js 16 Proxy: request-scoped CSP nonce and Preview deny-by-default.
import { PUBLIC_COMMERCE_PAUSED, isCommercePausedPath } from "@/config/commerce-visibility";
import { NextResponse, type NextRequest } from "next/server";
import {
  isPreviewSafetyMode,
  shouldBlockPreviewRequest,
} from "@/lib/server/deployment-safety";
import {
  buildContentSecurityPolicy,
  buildPreviewEnforcedContentSecurityPolicy,
  createCspNonce,
} from "@/lib/security/csp";
import { isAdEligibleUrl } from "@/lib/analytics-privacy";
import { allowedSignInCallback, authErrorCode } from "@/lib/auth-callback";
import {
  LEGACY_SAFETY_IMAGE_REDIRECTS,
  LEGACY_SAFETY_IMAGE_SLUGS,
} from "@/data/safety-image-library/legacy";

const NO_SCRIPT_CHATBOT_CSP =
  "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'";
const PUBLIC_SAFETY_LEARNING_PATH =
  /^\/e-learning\/safety(?:\/(?:first-class-health-officer|second-class-health-officer|occupational-safety-consultant|occupational-health-consultant))?\/?$/;
const SAFETY_IMAGE_DETAIL_PATH =
  /^\/materials\/safety-images\/([^/]+)(\/print)?\/?$/u;
const OLD_SAFETY_IMAGE_PILOT_ASSET_PATH = /^\/safety-images\/pilot(?:\/|$)/u;

function addCspResponseHeaders(
  response: NextResponse,
  strictPolicy: string,
  preview: boolean,
  development: boolean,
  secureTransport: boolean,
  noScriptChatbot: boolean,
): NextResponse {
  if (preview) {
    // Defense in depth for every dynamic Preview path. next.config.ts also
    // applies the same boundary to the global /(.*) matcher, including assets.
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    if (!response.headers.has("X-Safe-AI-Preview-Mode")) {
      response.headers.set("X-Safe-AI-Preview-Mode", "dry-run");
    }
  }
  if (noScriptChatbot) {
    // This endpoint returns a self-contained HTML document without framework
    // scripts. Keep its smaller route-level boundary enforced in every runtime;
    // the generic page CSP must not widen it after the Route Handler responds.
    response.headers.set("Content-Security-Policy", NO_SCRIPT_CHATBOT_CSP);
    response.headers.delete("Content-Security-Policy-Report-Only");
    response.headers.set("Referrer-Policy", "no-referrer");
    response.headers.set("Cache-Control", "private, no-store, max-age=0");
    if (!preview) {
      response.headers.set("X-Robots-Tag", "noindex, follow, noarchive");
    }
    return response;
  }
  const strictEnforcementVerified =
    !development &&
    !preview &&
    process.env.CSP_STRICT_ENFORCEMENT_VERIFIED?.trim().toLowerCase() ===
      "true";
  const strictEnforcementCandidate =
    !development &&
    preview &&
    process.env.CSP_STRICT_ENFORCEMENT_CANDIDATE?.trim().toLowerCase() ===
      "true";
  if (strictEnforcementVerified || strictEnforcementCandidate) {
    response.headers.set("Content-Security-Policy", strictPolicy);
    return response;
  }

  // Enforce the compatibility policy until a browser audit proves complete
  // framework, RSC, JSON-LD and third-party nonce coverage. A strict policy
  // that is known to report framework false positives is not useful telemetry;
  // promotion remains an explicit non-secret deployment switch above.
  response.headers.set(
    "Content-Security-Policy",
    buildPreviewEnforcedContentSecurityPolicy(development, secureTransport),
  );
  response.headers.delete("Content-Security-Policy-Report-Only");
  return response;
}

function sanitizedAuthPageUrl(request: NextRequest): URL | null {
  if (
    !["GET", "HEAD"].includes(request.method) ||
    !["/auth/error", "/auth/signin"].includes(request.nextUrl.pathname) ||
    !request.nextUrl.search
  ) {
    return null;
  }
  const sanitized = request.nextUrl.clone();
  sanitized.search = "";
  // The iOS app's sign-in hand-off and the Pro purchase start survive; any other
  // query (tokens etc.) is still dropped. Auth.js error codes come from a fixed list.
  const errorCode = authErrorCode(request.nextUrl.searchParams.get("error"));
  if (request.nextUrl.pathname === "/auth/error") {
    if (errorCode) sanitized.searchParams.set("error", errorCode);
    if (sanitized.search === request.nextUrl.search) return null;
    return sanitized;
  }
  const callbackUrl = allowedSignInCallback(request.nextUrl.searchParams.get("callbackUrl"));
  if (callbackUrl) {
    sanitized.searchParams.set("callbackUrl", callbackUrl);
    if (request.nextUrl.searchParams.get("reviewError") === "1") {
      sanitized.searchParams.set("reviewError", "1");
    }
    // Already canonical: serve the page instead of redirecting to itself.
    if (sanitized.search === request.nextUrl.search) return null;
  }
  return sanitized;
}

export function proxy(request: NextRequest) {
  if (OLD_SAFETY_IMAGE_PILOT_ASSET_PATH.test(request.nextUrl.pathname)) {
    return new NextResponse("Not Found", {
      status: 404,
      headers: {
        "Cache-Control": "private, no-store, max-age=0",
        "Content-Type": "text/plain; charset=utf-8",
        "X-Robots-Tag": "noindex, nofollow, noarchive",
      },
    });
  }
  const nonce = createCspNonce();
  const preview = isPreviewSafetyMode();
  // Next/Turbopackの実行形式はNODE_ENVが正本。Playwright等がVercelの
  // deployment labelだけを付けたnext devを起動しても、dev runtimeのevalを
  // 誤って遮断しない。実Preview／production buildはいずれもNODE_ENV=production。
  const development = process.env.NODE_ENV !== "production";
  const forwardedProtocol =
    request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ?? "";
  const secureTransport =
    request.nextUrl.protocol === "https:" || forwardedProtocol === "https";
  const strictPolicy = buildContentSecurityPolicy({
    nonce,
    development,
    secureTransport,
  });
  const noScriptChatbot = request.nextUrl.pathname === "/api/chatbot/no-script";
  // プレビュー環境の一律503より先に、新規購入の入口だけを閉じる。
  if (PUBLIC_COMMERCE_PAUSED && request.nextUrl.pathname === "/api/stripe/checkout") {
    return addCspResponseHeaders(
      NextResponse.json({ error: "Not Found" }, { status: 404, headers: { "Cache-Control": "private, no-store" } }),
      strictPolicy,
      preview,
      development,
      secureTransport,
      noScriptChatbot,
    );
  }
  if (isCommercePausedPath(request.nextUrl.pathname)) {
    return addCspResponseHeaders(
      NextResponse.redirect(new URL("/", request.url), 307),
      strictPolicy,
      preview,
      development,
      secureTransport,
      noScriptChatbot,
    );
  }
  const legacyMatch = SAFETY_IMAGE_DETAIL_PATH.exec(request.nextUrl.pathname);
  if (legacyMatch && LEGACY_SAFETY_IMAGE_SLUGS.has(legacyMatch[1])) {
    const replacement = LEGACY_SAFETY_IMAGE_REDIRECTS.get(legacyMatch[1]);
    if (replacement) {
      const destination = request.nextUrl.clone();
      destination.pathname = `/materials/safety-images/${replacement}${legacyMatch[2] ?? ""}`;
      destination.search = "";
      return addCspResponseHeaders(
        NextResponse.redirect(destination, 301),
        strictPolicy,
        preview,
        development,
        secureTransport,
        noScriptChatbot,
      );
    }
    return addCspResponseHeaders(
      new NextResponse("Gone", {
        status: 410,
        headers: {
          "Cache-Control": "private, no-store, max-age=0",
          "Content-Type": "text/plain; charset=utf-8",
          "X-Robots-Tag": "noindex, nofollow, noarchive",
        },
      }),
      strictPolicy,
      preview,
      development,
      secureTransport,
      noScriptChatbot,
    );
  }
  const sanitizedAuthUrl = sanitizedAuthPageUrl(request);
  if (sanitizedAuthUrl) {
    return addCspResponseHeaders(
      NextResponse.redirect(sanitizedAuthUrl, 307),
      strictPolicy,
      preview,
      development,
      secureTransport,
      noScriptChatbot,
    );
  }

  if (shouldBlockPreviewRequest(request.method, request.nextUrl.pathname)) {
    return addCspResponseHeaders(
      NextResponse.json(
        {
          ok: false,
          error: {
            code: "preview_side_effect_blocked",
            message: "検証環境では外部送信・保存・認証・決済を実行しません。",
          },
        },
        {
          status: 503,
          headers: {
            "Cache-Control": "private, no-store",
            "X-Robots-Tag": "noindex, nofollow, noarchive",
            "X-Safe-AI-Preview-Mode": "blocked",
          },
        },
      ),
      strictPolicy,
      preview,
      development,
      secureTransport,
      noScriptChatbot,
    );
  }

  // Next.js reads this request header and applies the nonce to framework and
  // page scripts. It must never be exposed as a stable identifier.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  // Overwrite any caller-supplied value. Only pass a decision to the layout,
  // never duplicate the URL or potentially sensitive query in another header.
  // EEA・英国・スイスの広告同意は AdSense「プライバシーとメッセージ」の
  // Google 認定 CMP に委ねる。サイト独自の初回案内は日本だけで表示し二重に尋ねない。
  // 2026-12-12 確認 https://support.google.com/adsense/answer/13554116?hl=ja
  // https://support.google.com/adsense/answer/10960768?hl=ja
  // https://vercel.com/docs/headers/request-headers#x-vercel-ip-country
  const adsEnabled = !preview && !development;
  const optOut = request.headers.get("dnt") === "1" || request.headers.get("sec-gpc") === "1";
  requestHeaders.set("x-privacy-opt-out", optOut ? "1" : "0");
  requestHeaders.set("x-show-cookie-notice", request.headers.get("x-vercel-ip-country") === "JP" ? "1" : "0");
  requestHeaders.set("x-ads-enabled", adsEnabled ? "1" : "0");
  const adEligible = adsEnabled && ["GET", "HEAD"].includes(request.method) && isAdEligibleUrl(request.url);
  requestHeaders.set("x-ad-eligible", adEligible ? "1" : "0");
  requestHeaders.set("Content-Security-Policy", strictPolicy);

  const response = addCspResponseHeaders(
    NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    }),
    strictPolicy,
    preview,
    development,
    secureTransport,
    noScriptChatbot,
  );
  // These exact routes are public, reviewed, query-free documents with no
  // server-rendered personal state. Their HTML may therefore be retained by
  // the learning-only service-worker cache after a successful visit.
  if (
    !preview &&
    ["GET", "HEAD"].includes(request.method) &&
    !request.nextUrl.search &&
    PUBLIC_SAFETY_LEARNING_PATH.test(request.nextUrl.pathname)
  ) {
    response.headers.set("Cache-Control", "public, max-age=0, must-revalidate");
    // Next/Vercel may replace Cache-Control after proxy execution because the
    // response carries a request-scoped CSP nonce. This explicit marker is
    // limited to the reviewed, non-personal route allowlist above and lets the
    // service worker distinguish those documents from every private response.
    response.headers.set("X-Safe-AI-Public-Offline", "safety-learning-v1");
  }
  if (
    request.nextUrl.pathname.startsWith("/materials/safety-images") &&
    request.nextUrl.search
  ) {
    response.headers.set("X-Robots-Tag", "noindex, follow, noarchive");
  }
  return response;
}

export const config = {
  // HTML, route handlers, robots and sitemap need the security boundary.
  // Immutable assets do not need a per-request nonce.
  matcher: [
    "/safety-images/:path*",
    "/((?!_next/static|_next/image|favicon.ico|favicon-32.png|apple-touch-icon.png|manifest.json|sw.js|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|woff|woff2)$).*)",
  ],
};
