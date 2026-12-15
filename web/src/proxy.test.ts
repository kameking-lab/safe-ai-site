import { COMMERCE_PATHS, PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { proxy } from "./proxy";

function scriptDirective(policy: string): string {
  return (
    policy
      .split(";")
      .map((value) => value.trim())
      .find((value) => value.startsWith("script-src ")) ?? ""
  );
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("Proxy CSP boundary", () => {
  it("serves the reviewed library boundary while keeping the old pilot private", () => {
    const library = proxy(new NextRequest("https://example.test/safety-images/library/originals/helmet-required.png"));
    expect(library.status).toBe(200);
    const pilot = proxy(new NextRequest("https://example.test/safety-images/pilot/helmet-required.webp"));
    expect(pilot.status).toBe(404);
    expect(pilot.headers.get("cache-control")).toContain("no-store");
    expect(pilot.headers.get("x-robots-tag")).toBe("noindex, nofollow, noarchive");
  });

  it("redirects equivalent legacy details, returns 410 for retired ones, and noindexes query variants", () => {
    const redirect = proxy(new NextRequest("https://example.test/materials/safety-images/full-harness-required?text=secret"));
    expect(redirect.status).toBe(301);
    expect(redirect.headers.get("location")).toBe("https://example.test/materials/safety-images/full-body-harness-required");

    const suspendedLoad = proxy(new NextRequest("https://example.test/materials/safety-images/overhead-load-caution"));
    expect(suspendedLoad.status).toBe(301);
    expect(suspendedLoad.headers.get("location")).toBe("https://example.test/materials/safety-images/no-under-suspended-load");

    const gone = proxy(new NextRequest("https://example.test/materials/safety-images/photo-record"));
    expect(gone.status).toBe(410);
    expect(gone.headers.get("x-robots-tag")).toContain("noindex");

    for (const legacySlug of [
      "hearing-protection-required",
      "asbestos-work-area",
      "pedestrian-crossing",
    ]) {
      expect(proxy(new NextRequest(`https://example.test/materials/safety-images/${legacySlug}`)).status).toBe(410);
    }

    const query = proxy(new NextRequest("https://example.test/materials/safety-images/helmet-required?lang=vi&text=secret"));
    expect(query.headers.get("x-robots-tag")).toBe("noindex, follow, noarchive");
  });

  it("only forwards an ad decision for eligible requests and ignores spoofed headers", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "production");
    const decision = (path: string, headers: Record<string, string> = {}) =>
      proxy(new NextRequest(`https://example.test${path}`, {
        headers: { "x-ad-eligible": "1", "x-vercel-ip-country": "JP", ...headers },
      })).headers.get("x-middleware-request-x-ad-eligible");
    expect(decision("/laws")).toBe("1");
    for (const country of ["DE", "GB", "CH", "US", "", "JP, DE"]) {
      expect(decision("/laws", { "x-vercel-ip-country": country })).toBe("1");
    }
    const unknown = proxy(new NextRequest("https://example.test/laws", {
      headers: { "x-ad-eligible": "1" },
    }));
    expect(unknown.headers.get("x-middleware-request-x-ad-eligible")).toBe("1");
    expect(decision("/laws?query=text")).toBe("0");
    expect(decision("/account")).toBe("0");
    for (const name of ["dnt", "sec-gpc"]) {
      const result = proxy(new NextRequest("https://example.test/laws", {
        headers: { [name]: "1", "x-privacy-opt-out": "0" },
      }));
      expect(result.headers.get("x-middleware-request-x-privacy-opt-out")).toBe("1");
      expect(result.headers.get("x-middleware-request-x-ad-eligible")).toBe("1");
    }
    for (const country of ["JP", "DE", "GB", "CH", ""]) {
      const result = proxy(new NextRequest("https://example.test/laws", {
        headers: { "x-vercel-ip-country": country, "x-show-cookie-notice": "1" },
      }));
      expect(result.headers.get("x-middleware-request-x-show-cookie-notice")).toBe(country === "JP" ? "1" : "0");
    }
    vi.stubEnv("VERCEL_ENV", "preview");
    expect(decision("/laws")).toBe("0");
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("NODE_ENV", "development");
    expect(decision("/laws")).toBe("0");
  });

  it("production defaults to compatibility enforcement until framework nonce coverage is verified", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("CSP_STRICT_ENFORCEMENT_VERIFIED", "");
    const first = proxy(new NextRequest("https://example.test/search?q=safe"));
    const second = proxy(new NextRequest("https://example.test/search?q=safe"));
    const firstPolicy = first.headers.get("content-security-policy") ?? "";
    const secondPolicy = second.headers.get("content-security-policy") ?? "";

    expect(scriptDirective(firstPolicy)).toContain("'unsafe-inline'");
    expect(scriptDirective(firstPolicy)).not.toContain("'strict-dynamic'");
    expect(firstPolicy).toBe(secondPolicy);
    expect(first.headers.get("content-security-policy-report-only")).toBeNull();
    expect(
      second.headers.get("content-security-policy-report-only"),
    ).toBeNull();
  });

  it("allows strict production enforcement only after an explicit verified gate", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("CSP_STRICT_ENFORCEMENT_VERIFIED", "true");
    const response = proxy(new NextRequest("https://example.test/search"));
    const enforced = response.headers.get("content-security-policy") ?? "";

    expect(scriptDirective(enforced)).not.toContain("'unsafe-inline'");
    expect(scriptDirective(enforced)).toContain("'strict-dynamic'");
    expect(
      response.headers.get("content-security-policy-report-only"),
    ).toBeNull();
  });

  it("enforces the self-contained no-script chatbot boundary in every runtime", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("VERCEL_ENV", "development");
    const response = proxy(
      new NextRequest("http://localhost/api/chatbot/no-script", {
        method: "POST",
      }),
    );
    const policy = response.headers.get("content-security-policy") ?? "";

    expect(policy).toBe(
      "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
    );
    expect(policy).not.toContain("script-src");
    expect(
      response.headers.get("content-security-policy-report-only"),
    ).toBeNull();
    expect(response.headers.get("referrer-policy")).toBe("no-referrer");
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(response.headers.get("x-robots-tag")).toBe(
      "noindex, follow, noarchive",
    );
  });

  it("Preview keeps compatibility enforcement without invalid strict telemetry", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("CSP_STRICT_ENFORCEMENT_CANDIDATE", "");
    const response = proxy(new NextRequest("https://example.test/search"));
    const enforced = response.headers.get("content-security-policy") ?? "";

    expect(scriptDirective(enforced)).toContain("'unsafe-inline'");
    expect(
      response.headers.get("content-security-policy-report-only"),
    ).toBeNull();
  });

  it("allows strict Preview enforcement only for the explicit candidate gate", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("CSP_STRICT_ENFORCEMENT_CANDIDATE", "true");
    vi.stubEnv("CSP_STRICT_ENFORCEMENT_VERIFIED", "true");
    const response = proxy(new NextRequest("https://example.test/chatbot"));
    const enforced = response.headers.get("content-security-policy") ?? "";

    expect(scriptDirective(enforced)).not.toContain("'unsafe-inline'");
    expect(scriptDirective(enforced)).toContain("'strict-dynamic'");
    expect(
      response.headers.get("content-security-policy-report-only"),
    ).toBeNull();
  });

  it("ignores the Preview candidate gate in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("CSP_STRICT_ENFORCEMENT_CANDIDATE", "true");
    vi.stubEnv("CSP_STRICT_ENFORCEMENT_VERIFIED", "");
    const response = proxy(new NextRequest("https://example.test/laws"));

    expect(
      scriptDirective(response.headers.get("content-security-policy") ?? ""),
    ).toContain("'unsafe-inline'");
    expect(
      response.headers.get("content-security-policy-report-only"),
    ).toBeNull();
  });

  it("ignores the production verified gate in Preview", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("CSP_STRICT_ENFORCEMENT_CANDIDATE", "");
    vi.stubEnv("CSP_STRICT_ENFORCEMENT_VERIFIED", "true");
    const response = proxy(new NextRequest("https://example.test/laws"));

    expect(
      scriptDirective(response.headers.get("content-security-policy") ?? ""),
    ).toContain("'unsafe-inline'");
    expect(
      response.headers.get("content-security-policy-report-only"),
    ).toBeNull();
  });

  it("does not configure a CSP collector for query, token, or PII", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "preview");
    const response = proxy(
      new NextRequest(
        "https://example.test/search?q=作業本文&token=secret&email=user%40example.test",
      ),
    );
    const reportOnly =
      response.headers.get("content-security-policy-report-only") ?? "";

    expect(reportOnly).not.toMatch(/report-uri|report-to/i);
    expect(response.headers.get("reporting-endpoints")).toBeNull();
    expect(response.headers.get("report-to")).toBeNull();
    expect(response.headers.get("nel")).toBeNull();
    expect(
      response.headers.get("content-security-policy-report-only"),
    ).toBeNull();
    expect(reportOnly).not.toMatch(/作業本文|secret|user%40|user@/i);
  });

  it("Preview side-effect blocks retain CSP and noindex headers", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "preview");
    const response = proxy(
      new NextRequest("https://example.test/api/admin/change", {
        method: "POST",
      }),
    );

    expect(response.status).toBe(503);
    expect(response.headers.get("x-robots-tag")).toBe(
      "noindex, nofollow, noarchive",
    );
    expect(response.headers.get("content-security-policy")).toBeTruthy();
    expect(
      response.headers.get("content-security-policy-report-only"),
    ).toBeNull();
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "preview_side_effect_blocked" },
    });
  });

  it("forces dry-run and noindex on ordinary Preview paths", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "preview");

    for (const pathname of ["/", "/chatbot", "/law-search", "/unknown-path"]) {
      const response = proxy(
        new NextRequest(`https://example.test${pathname}`),
      );
      expect(response.headers.get("x-safe-ai-preview-mode")).toBe("dry-run");
      expect(response.headers.get("x-robots-tag")).toBe(
        "noindex, nofollow, noarchive",
      );
    }
  });

  it("strips query and token material from auth presentation pages", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "production");
    const response = proxy(
      new NextRequest(
        "https://example.test/auth/error?error=AccessDenied&token=secret",
      ),
    );

    expect(response.status).toBe(307);
    // Only a fixed Auth.js error code survives, so the page can say why.
    expect(response.headers.get("location")).toBe(
      "https://example.test/auth/error?error=AccessDenied",
    );
    expect(response.headers.get("location")).not.toContain("token");
    expect(response.headers.get("content-security-policy")).toBeTruthy();
    const unknown = proxy(new NextRequest("https://example.test/auth/error?error=<script>"));
    expect(unknown.headers.get("location")).toBe("https://example.test/auth/error");
    expect(proxy(new NextRequest("https://example.test/auth/error?error=OAuthAccountNotLinked")).status).toBe(200);
  });

  it("keeps the Pro purchase start as the sign-in callback, and nothing looser", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "production");
    for (const callback of ["/pricing/start", `/pricing/start?returnTo=${encodeURIComponent("/chatbot")}`]) {
      const canonical = `https://example.test/auth/signin?callbackUrl=${encodeURIComponent(callback)}`;
      expect(proxy(new NextRequest(canonical)).status).toBe(200);
    }
    for (const other of ["/pricing/start?returnTo=https://evil.example", "/pricing/start?returnTo=%2F%2Fevil.example", "/pricing/startx"]) {
      const response = proxy(new NextRequest(`https://example.test/auth/signin?callbackUrl=${encodeURIComponent(other)}`));
      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toBe("https://example.test/auth/signin");
    }
  });

  it("keeps only the iOS app's sign-in callback so login returns to the app", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "production");
    const callback =
      "/api/mobile/v1/auth/authorize?flow=11111111-2222-4333-8444-555555555555&confirmed=1";
    const canonical = `https://example.test/auth/signin?callbackUrl=${encodeURIComponent(callback)}`;
    // The exact URL the authorize route redirects to is served as is.
    const served = proxy(new NextRequest(canonical));
    expect(served.status).toBe(200);
    expect(served.headers.get("location")).toBeNull();
    // Extra parameters are dropped, the native callback survives.
    const extra = proxy(new NextRequest(`${canonical}&token=secret&reviewError=1`));
    expect(extra.status).toBe(307);
    expect(extra.headers.get("location")).toBe(`${canonical}&reviewError=1`);
    expect(proxy(new NextRequest(`${canonical}&reviewError=1`)).status).toBe(200);
    // Any other callback is still stripped.
    for (const other of ["/account", "https://evil.example/api/mobile/v1/auth/authorize?flow=11111111-2222-4333-8444-555555555555", `${callback}&next=/x`]) {
      const response = proxy(new NextRequest(`https://example.test/auth/signin?callbackUrl=${encodeURIComponent(other)}`));
      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toBe("https://example.test/auth/signin");
    }
  });

  it("uses the actual Next runtime mode when a dev server carries a deployment label", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("CSP_STRICT_ENFORCEMENT_VERIFIED", "true");
    vi.stubEnv("CSP_STRICT_ENFORCEMENT_CANDIDATE", "true");
    const response = proxy(new NextRequest("https://example.test/laws"));
    const script = scriptDirective(
      response.headers.get("content-security-policy") ?? "",
    );

    expect(script).toContain("'unsafe-inline'");
    expect(script).toContain("'unsafe-eval'");
    expect(script).not.toContain("'strict-dynamic'");
  });

  it("allows offline retention only for exact, query-free public safety learning documents", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "production");

    for (const pathname of [
      "/e-learning/safety",
      "/e-learning/safety/first-class-health-officer",
      "/e-learning/safety/second-class-health-officer",
      "/e-learning/safety/occupational-safety-consultant",
      "/e-learning/safety/occupational-health-consultant",
    ]) {
      const response = proxy(
        new NextRequest(`https://example.test${pathname}`),
      );
      expect(response.headers.get("cache-control")).toBe(
        "public, max-age=0, must-revalidate",
      );
      expect(response.headers.get("x-safe-ai-public-offline")).toBe(
        "safety-learning-v1",
      );
    }

    for (const url of [
      "https://example.test/e-learning/safety?user=1",
      "https://example.test/e-learning/safety/not-published",
      "https://example.test/account",
      "https://example.test/laws",
    ]) {
      const response = proxy(new NextRequest(url));
      expect(response.headers.get("cache-control")).toBeNull();
      expect(response.headers.get("x-safe-ai-public-offline")).toBeNull();
    }
  });

  it("does not make Preview learning documents cacheable", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "preview");
    const response = proxy(
      new NextRequest("https://example.test/e-learning/safety"),
    );

    expect(response.headers.get("cache-control")).toBeNull();
    expect(response.headers.get("x-safe-ai-public-offline")).toBeNull();
    expect(response.headers.get("x-safe-ai-preview-mode")).toBe("dry-run");
  });
});

describe("販売・受託ページの一時停止", () => {
  it.each([...COMMERCE_PATHS, "/pricing/start", "/pricing/terms", "/pricing/success"])("%s は停止中だけトップへ一時転送する", (path) => {
    const response = proxy(new NextRequest("https://example.test" + path + "/?returnTo=private"));
    expect(response.status).toBe(PUBLIC_COMMERCE_PAUSED ? 307 : 200);
    expect(response.headers.get("location")).toBe(PUBLIC_COMMERCE_PAUSED ? "https://example.test/" : null);
  });

  it("ウェブの購入開始はプレビューでも停止中は404を返す", () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    const response = proxy(new NextRequest("https://example.test/api/stripe/checkout", { method: "POST" }));
    expect(response.status).toBe(PUBLIC_COMMERCE_PAUSED ? 404 : 503);
    expect(response.headers.get("cache-control")).toContain("no-store");
  });

  it.each(["/api/webhooks/stripe", "/api/stripe/webhook", "/api/mobile/v1/billing/config", "/account", "/contact?category=training"])("%s を転送しない", (path) => {
    const response = proxy(new NextRequest("https://example.test" + path));
    expect(response.headers.get("location")).toBeNull();
  });
});
