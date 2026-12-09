
import { describe, expect, it } from "vitest";
import { GET, POST } from "./route";

describe("legacy email draft URL", () => {
  it("redirects bookmarked drafts to the matching inquiry", () => {
    const response = GET(new Request("https://example.test/contact/automation-email/draft?type=ppe-selection"));
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("https://example.test/contact?category=other&theme=ppe-selection");
  });

  it("does not replay the old POST or put submitted text in the URL", () => {
    const response = POST(new Request("https://example.test/contact/automation-email/draft", {
      method: "POST", body: "name=private",
    }));
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("https://example.test/contact?category=automation");
    expect(response.headers.get("cache-control")).toBe("no-store");
  });
});
