
import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getInquiryPrefill, inquiryTopicHref } from "@/lib/inquiry/topics";
import ContactPage, { metadata } from "./page";

afterEach(() => vi.unstubAllEnvs());

describe("/contact page", () => {
  it("hands off allowed query IDs without copying arbitrary text or duplicates", () => {
    expect(inquiryTopicHref("heat-illness-training")).toBe("/contact?category=training&theme=heat-illness-training");
    if (PUBLIC_COMMERCE_PAUSED) {
      for (const query of [
        { category: "training", theme: "heat-illness-training" },
        { category: "automation", theme: ["csv-reporting", "manuals"] },
        { category: "training", theme: "visitor@example.invalid" },
        { course: "fullharness", topic: "edu-pack" },
        { category: "training", theme: "hazard-fall" },
        { tab: "business" },
      ]) expect(getInquiryPrefill(query)).toEqual({ category: "", theme: "" });
      return;
    }
    expect(getInquiryPrefill({ category: "training", theme: "heat-illness-training" })).toMatchObject({
      category: "training", theme: "熱中症予防",
    });
    expect(getInquiryPrefill({ category: "training", theme: "visitor@example.invalid" })).toEqual({ category: "training", theme: "" });
    expect(getInquiryPrefill({ category: "automation", theme: ["csv-reporting", "manuals"] })).toEqual({ category: "automation", theme: "" });
    expect(getInquiryPrefill({ course: "fullharness", topic: "edu-pack" })).toMatchObject({ category: "training", topic: "fullharness" });
    expect(getInquiryPrefill({ category: "training", theme: "hazard-fall" })).toMatchObject({ category: "training", theme: "墜落・転落の安全教育" });
  });

  it.each(["demo", "business-plan", "custom", "lms-waitlist"])("旧リンク %s の営業テーマを停止中は引き継がない", (topic) => {
    for (const query of [{ category: topic }, { category: "other", theme: topic }, { course: topic }]) {
      const prefill = getInquiryPrefill(query);
      if (PUBLIC_COMMERCE_PAUSED) expect(prefill).toEqual({ category: "feedback", theme: "" });
      else expect(prefill).toMatchObject({ category: "other", topic });
    }
  });

  it("AI導入の相談と保護具選定を区別する", () => {
    expect(getInquiryPrefill({ theme: "ai-utilization" }).category).toBe(PUBLIC_COMMERCE_PAUSED ? "" : "ai");
    expect(getInquiryPrefill({ theme: "ppe-selection" }).theme).toBe("保護具選定");
  });

  it("renders a reachable no-script email fallback without publishing the private inbox", async () => {
    vi.stubEnv("INQUIRY_PUBLIC_EMAIL", "public@example.invalid");
    vi.stubEnv("INQUIRY_INBOX", "private@example.invalid");
    const html = renderToStaticMarkup(await ContactPage({ searchParams: Promise.resolve({ category: "training" }) }));
    expect(metadata.alternates?.canonical).toBe("/contact");
    expect(html).toContain("mailto:public@example.invalid");
    expect(html).not.toContain("private@example.invalid");
    expect(html.includes("出張講習のご案内")).toBe(!PUBLIC_COMMERCE_PAUSED);
    expect(html.includes("業務自動化・業務委託のご案内")).toBe(!PUBLIC_COMMERCE_PAUSED);
  });
});
