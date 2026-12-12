import { describe, expect, it } from "vitest";
import { INDIVIDUALLY_VERIFIED_NOTICE_IDS } from "@/data/public-mhlw-notices";
import {
  AD_READING_PAGES,
  isAdEligiblePath,
  isAdEligibleUrl,
  isOptionalTrackingPath,
  isOptionalTrackingUrl,
  hasPrivacySignalOptOut,
  sanitizedAnalyticsLocation,
  sanitizeAnalyticsParams,
} from "./analytics-privacy";

describe("analytics privacy", () => {
  it("allows substantive indexable public content and tools only", () => {
    for (const path of [
      "/",
      "/law-hierarchy",
      "/law-navi/topics/forklift",
      "/law-navi/347M50002000032/563",
      "/morning-briefing",
      "/accidents-analytics",
      "/training/safety-seminars/fall-prevention",
      "/training/visual-ky",
      "/training/visual-ky/scaffold-fall",
      "/fatal-accidents",
      "/fatal-accidents/by-industry",
      "/fatal-accidents/2022-D-000247",
      "/chemical-database",
      "/tools/construction-calculators/concrete-quantity",
      "/construction-calc/rebar-mass",
      "/laws",
      "/guides/ky-sheet",
      "/laws/glossary",
      "/guides/safety-signage",
      "/guides/chemical-ra-create-simple",
      "/circulars/mhlw-notice-0014",
    ]) {
      expect(isAdEligiblePath(path), path).toBe(true);
    }
    for (const path of [
      "/accident-news",
      "/e-learning/safety/first-class-health-officer",
      "/laws/bcp",
      "/laws/gig-work",
      "/laws/freelance-rosai",
      "/search",
      "/chatbot",
      "/account",
      "/auth/signin",
      "/api/chat",
      "/admin",
      "/signage",
      "/signage/map",
      "/privacy",
      "/terms",
      "/contact",
      "/about/operator",
      "/api",
      "/account/settings",
      "/auth/error",
      "/404",
      "/not-found",
      "/law-navi/347M50002000032/9999999",
      "/fatal-accidents/2022-D-999999",
      "/chemical-database/00-00-0",
      "/chemical-database/463-82-1", // 実在するが公式参照先がない noindex 詳細
      "/tools/construction-calculators/unknown",
      "/materials/safety-images/unknown",
      "/fatal-accidents/print",
      "/payment",
      "/pricing",
      "/ky",
      "/stats",
      "/accidents",
      "/accidents/mhlw-100620",
      "/education",
      "/e-learning",
      "/e-learning/safety/occupational-health-consultant",
      "/training/safety-seminars/terms",
      "/training/visual-ky/today",
      "/training/visual-ky/unknown",
      "/law-navi/topics/unknown",
      "/guides/industry-accident-reports",
      "/training/visual-ky/scaffold-fall/print",
      "/training/visual-ky/scaffold-fall/facilitator",
      "/guides/annual-safety-plan-generator",
      "/construction-calc",
      "/e-learning/exams/qualification",
      "/heat-illness-prevention/wbgt-calculator",
      "/articles/fall-prevention/print",
      "/articles/unknown",
      "/articles/heat-stroke-2025-mandatory",
      "/circulars/notice-2026",
      "/circulars/mhlw-notice-9999",
      "/circulars/mhlw-notice-0015",
    ]) {
      expect(isAdEligiblePath(path), path).toBe(false);
    }
    expect(isAdEligibleUrl("https://example.test/articles/fall-prevention?q=worker-name")).toBe(false);
    expect(isAdEligibleUrl("https://example.test/guides/ky-sheet")).toBe(true);
  });

  it("keeps detail pages aligned with public, indexable content", () => {
    for (const path of AD_READING_PAGES) {
      expect(isAdEligibleUrl(path), path).toBe(true);
      const slug = path.split("/").at(-1)!;
      if (path.startsWith("/circulars/")) expect(INDIVIDUALLY_VERIFIED_NOTICE_IDS.has(slug)).toBe(true);
    }
  });

  it("rejects sensitive, unknown and noindex query variants even for listed paths", () => {
    for (const url of [
      "/laws?tab=chat", "/laws?q=input", "/laws#access_token=test", "/laws?custom=input",
      "/law-navi/topics/crane?email=test", "/training/visual-ky/scaffold-fall?utm_source=share",
      "/training/safety-seminars/fall-prevention?view=slides", "/guides%2Fky-sheet",
    ]) expect(isAdEligibleUrl(url), url).toBe(false);
    expect(isAdEligibleUrl("/laws#law-revisions")).toBe(true);
  });

  it("denies unfinished reading routes including encoded and trailing-slash variants", () => {
    for (const path of ["/laws/bcp", "/laws/gig-work", "/laws/freelance-rosai"]) {
      for (const variant of [path, `${path}/`, path.replace("laws", "%6caws"), `${path}/print`]) {
        expect(isAdEligiblePath(variant)).toBe(false);
        expect(isAdEligibleUrl(`https://example.test${variant}?year=2026`)).toBe(false);
      }
    }
  });

  it("excludes free-text and private workflows", () => {
    for (const path of [
      "/search",
      "/chatbot/share/private-token",
      "/meeting/contribute/private-id",
      "/auth/callback",
      "/api/auth/callback",
      "/admin",
      "/site-records",
      "/safety-diary",
      "/strategy/plan-generator",
      "/pricing/success",
      "/pricing/success/session-placeholder",
      "/pricing/cancel",
      "/risk",
      "/contact/automation-email",
      "/contact/automation-email/draft",
    ]) {
      expect(isOptionalTrackingPath(path), path).toBe(false);
    }
    expect(isOptionalTrackingPath("/laws")).toBe(true);
    expect(
      isOptionalTrackingUrl(
        "https://www.anzen-ai-portal.jp/risk?area=tokyo-shinjuku",
      ),
    ).toBe(false);
  });

  it("rejects token/search params and strips unrelated query params and fragments", () => {
    expect(isOptionalTrackingUrl("https://example.test/laws?access_token=secret")).toBe(false);
    expect(isOptionalTrackingUrl("https://example.test/laws?q=worker-name")).toBe(false);
    expect(isOptionalTrackingUrl("https://example.test/laws?year=2026")).toBe(true);
    expect(
      isOptionalTrackingUrl(
        "https://example.test/services/automation?consultationType=training",
      ),
    ).toBe(false);
    expect(
      isOptionalTrackingUrl(
        "https://example.test/training/visual-ky/scaffold-fall?result=complete",
      ),
    ).toBe(false);
    expect(
      isOptionalTrackingUrl(
        "https://example.test/training/visual-ky/scaffold-fall/print?format=morning",
      ),
    ).toBe(false);
    expect(
      isOptionalTrackingUrl(
        "https://example.test/training/visual-ky/scaffold-fall",
      ),
    ).toBe(true);
    expect(sanitizedAnalyticsLocation("https://example.test/laws?year=2026#section")).toEqual({
      page_path: "/laws",
      page_location: "https://example.test/laws",
    });
  });

  it("keeps only known source and medium labels in the page view location", () => {
    expect(sanitizedAnalyticsLocation(
      "https://example.test/morning-briefing?utm_medium=referral&utm_campaign=fall&utm_source=share&filter=worker#scaffold-fall",
    )).toEqual({
      page_path: "/morning-briefing",
      page_location: "https://example.test/morning-briefing?utm_source=share&utm_medium=referral",
    });
    expect(sanitizedAnalyticsLocation(
      "https://example.test/accident-news?utm_source=share&email=worker%40example.test",
    )).toBeNull();
  });

  it("drops personal, unknown, and repeated attribution values", () => {
    expect(sanitizedAnalyticsLocation(
      "https://example.test/accident-news?utm_source=worker%40example.test&utm_medium=referral",
    )?.page_location).toBe("https://example.test/accident-news?utm_medium=referral");
    expect(sanitizedAnalyticsLocation(
      "https://example.test/accident-news?utm_source=share&utm_source=0123456789&utm_medium=worker-name",
    )?.page_location).toBe("https://example.test/accident-news");
  });

  it("drops query-like and identifying custom event parameters", () => {
    const marker = "privacy-audit-marker@example.test";
    const safe = sanitizeAnalyticsParams({
      query: marker,
      email: marker,
      page_location: `/search?q=${marker}`,
      result_count: 3,
      category: "laws",
    });
    expect(JSON.stringify(safe)).not.toContain(marker);
    expect(safe).toEqual({ result_count: 3, category: "laws" });
  });

  it("allows the fixed public KY share attribution and keeps private RA excluded", () => {
    const ky = "https://example.test/training/visual-ky/scaffold-fall";
    expect(isOptionalTrackingUrl(`${ky}?utm_source=share`)).toBe(true);
    expect(sanitizedAnalyticsLocation(`${ky}?utm_source=share&utm_medium=messaging`)?.page_location)
      .toBe(`${ky}?utm_source=share&utm_medium=messaging`);
    expect(isOptionalTrackingUrl(`${ky}?utm_source=share&result=complete`)).toBe(false);
    expect(isOptionalTrackingUrl(`${ky}?utm_source=share#progress`)).toBe(false);
    expect(isOptionalTrackingUrl(`${ky}?utm_source=share&utm_medium=worker-name`)).toBe(false);
    expect(sanitizedAnalyticsLocation("https://example.test/chemical-ra?utm_source=share")).toBeNull();
  });

  it("honors DNT and GPC before optional analytics", () => {
    Object.defineProperty(navigator, "doNotTrack", {
      configurable: true,
      value: "1",
    });
    expect(hasPrivacySignalOptOut()).toBe(true);

    Object.defineProperty(navigator, "doNotTrack", {
      configurable: true,
      value: "0",
    });
    Object.defineProperty(navigator, "globalPrivacyControl", {
      configurable: true,
      value: true,
    });
    expect(hasPrivacySignalOptOut()).toBe(true);

    Object.defineProperty(navigator, "globalPrivacyControl", {
      configurable: true,
      value: false,
    });
    expect(hasPrivacySignalOptOut()).toBe(false);
  });
});
