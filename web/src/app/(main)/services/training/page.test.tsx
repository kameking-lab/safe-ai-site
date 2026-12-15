
// @vitest-environment jsdom
import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import TrainingServicePage, { metadata } from "./page";
import { getInquiryPrefill } from "@/lib/inquiry/topics";

afterEach(cleanup);

describe("training service", () => {
  it("links all six programs to the correct inquiry theme and presents individual estimates", () => {
    const { container } = render(<TrainingServicePage />);
    if (PUBLIC_COMMERCE_PAUSED) {
      expect(metadata).toEqual({});
      expect(container.innerHTML).toBe("");
      return;
    }
    expect(metadata.alternates?.canonical).toBe("/services/training");
    const links = screen.getAllByRole("link", { name: /このテーマで相談/ });
    expect(links).toHaveLength(6);
    for (const link of links) {
      const url = new URL(link.getAttribute("href")!, "https://example.test");
      expect(url.pathname).toBe("/contact");
      expect(getInquiryPrefill(Object.fromEntries(url.searchParams))).toMatchObject({
        category: "training", theme: expect.stringMatching(/.+/),
      });
    }
    expect(container.textContent).toContain("お見積り");
    expect(container.textContent).toContain("55,000円");
    expect(container.textContent).toContain("88,000円");
    expect(screen.getByRole("heading", { name: "料金の目安" })).toBeDefined();
    const schemas = [...container.querySelectorAll('script[type="application/ld+json"]')]
      .flatMap((script) => JSON.parse(script.textContent ?? "null"));
    expect(schemas.map((schema) => schema["@type"])).toEqual(
      expect.arrayContaining(["Service", "Organization", "FAQPage"]),
    );
    expect(schemas.find((schema) => schema["@type"] === "FAQPage").mainEntity).toHaveLength(4);
    expect(screen.queryByRole("region", { name: "掲載・認定" })).toBeNull();
  });
});
