
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getInquiryPrefill, inquiryTopicHref } from "@/lib/inquiry/topics";
import ContactPage, { metadata } from "./page";

afterEach(() => vi.unstubAllEnvs());

describe("/contact page", () => {
  it("hands off allowed query IDs without copying arbitrary text or duplicates", () => {
    expect(inquiryTopicHref("heat-illness-training")).toBe("/contact?category=training&theme=heat-illness-training");
    expect(getInquiryPrefill({ category: "training", theme: "heat-illness-training" })).toMatchObject({
      category: "training", theme: "熱中症予防",
    });
    expect(getInquiryPrefill({ category: "training", theme: "visitor@example.invalid" })).toEqual({ category: "training", theme: "" });
    expect(getInquiryPrefill({ category: "automation", theme: ["csv-reporting", "manuals"] })).toEqual({ category: "automation", theme: "" });
    expect(getInquiryPrefill({ course: "fullharness", topic: "edu-pack" })).toMatchObject({ category: "training", topic: "fullharness" });
    expect(getInquiryPrefill({ category: "training", theme: "hazard-fall" })).toMatchObject({ category: "training", theme: "墜落・転落の安全教育" });
  });

  it("renders a reachable no-script email fallback without publishing the private inbox", async () => {
    vi.stubEnv("INQUIRY_PUBLIC_EMAIL", "public@example.invalid");
    vi.stubEnv("INQUIRY_INBOX", "private@example.invalid");
    const html = renderToStaticMarkup(await ContactPage({ searchParams: Promise.resolve({ category: "training" }) }));
    expect(metadata.alternates?.canonical).toBe("/contact");
    expect(html).toContain("mailto:public@example.invalid");
    expect(html).not.toContain("private@example.invalid");
    expect(html).toContain("出張講習のご案内");
  });
});
