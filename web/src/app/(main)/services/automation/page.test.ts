
import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import { describe, expect, it } from "vitest";
import AutomationServicePage, { generateMetadata } from "./page";
import { buildAutomationServiceSchema } from "./automation-service-schema";

describe("automation service routing and metadata", () => {
  it("keeps the canonical page and excludes old query variants from indexing", async () => {
    const standard = await generateMetadata({ searchParams: Promise.resolve({}) });
    const queried = await generateMetadata({ searchParams: Promise.resolve({ consultationType: "training-materials" }) });
    if (PUBLIC_COMMERCE_PAUSED) {
      expect(standard).toEqual({});
      expect(queried).toEqual({});
      expect(await AutomationServicePage({ searchParams: Promise.resolve({}) })).toBeNull();
      return;
    }
    expect(standard.robots).toEqual({ index: true, follow: true });
    expect(queried.robots).toEqual({ index: false, follow: true });
    expect(queried.alternates?.canonical).toBe("/services/automation");
    expect(buildAutomationServiceSchema().availableChannel.serviceUrl).toBe("https://www.anzen-ai-portal.jp/contact?category=automation");
  });

  it("redirects a legacy automation URL to the corresponding new category and theme", async () => {
    if (PUBLIC_COMMERCE_PAUSED) {
      expect(await AutomationServicePage({ searchParams: Promise.resolve({ consultationType: "training-materials" }) })).toBeNull();
      return;
    }
    await expect(AutomationServicePage({ searchParams: Promise.resolve({ consultationType: "training-materials" }) })).rejects.toMatchObject({
      digest: expect.stringContaining("/contact?category=training&theme=training-materials"),
    });
  });
});
