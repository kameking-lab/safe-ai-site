
// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AutomationServiceContent from "./AutomationServiceContent";

const replace = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
afterEach(() => {
  cleanup();
  replace.mockReset();
  window.history.replaceState(null, "", "/");
});

describe("/services/automation", () => {
  it("provides estimates and theme-specific links to the single form", () => {
    const { container } = render(<AutomationServiceContent />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("業務自動化の外注・業務委託");
    expect(screen.getByRole("heading", { name: "ご相談とお見積り" })).toBeDefined();
    expect(container.querySelector("form")).toBeNull();
    expect(screen.getByRole("link", { name: "自動化・業務委託を相談する" }).getAttribute("href")).toBe("/contact?category=automation");
    const hrefs = screen.getAllByRole("link", { name: /このテーマで相談/ }).map((link) => link.getAttribute("href"));
    expect(hrefs).toContain("/contact?category=automation&theme=csv-reporting");
    expect(hrefs).toContain("/contact?category=ai&theme=ai-utilization");
    expect(container.textContent).not.toMatch(/33,000円|初回30分/);
  });

  it("forwards the old consultation hash and offers a regular link as a fallback", () => {
    window.history.replaceState(null, "", "/services/automation#consult-form");
    render(<AutomationServiceContent />);
    expect(replace).toHaveBeenCalledWith("/contact?category=automation");
    expect(screen.getByRole("link", { name: "お問い合わせフォームへ" }).getAttribute("href")).toBe("/contact?category=automation");
  });
});
