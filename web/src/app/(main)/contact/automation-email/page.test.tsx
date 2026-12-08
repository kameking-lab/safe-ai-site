
import { describe, expect, it } from "vitest";
import AutomationEmailContactPage from "./page";

describe("legacy email URL", () => {
  it("redirects to the automation category", async () => {
    await expect(AutomationEmailContactPage({})).rejects.toMatchObject({
      digest: expect.stringContaining("/contact?category=automation"),
    });
  });

  it("preserves the PPE topic", async () => {
    await expect(AutomationEmailContactPage({ searchParams: Promise.resolve({ subject: "ppe-selection" }) })).rejects.toMatchObject({
      digest: expect.stringContaining("/contact?category=other&theme=ppe-selection"),
    });
  });
});
