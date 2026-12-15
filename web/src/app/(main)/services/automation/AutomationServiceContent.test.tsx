
// @vitest-environment jsdom
import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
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
    if (PUBLIC_COMMERCE_PAUSED) {
      expect(container.innerHTML).toBe("");
      return;
    }
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("業務自動化の外注・業務委託");
    expect(screen.getByRole("heading", { name: "ご依頼の流れ" })).toBeDefined();
    expect(container.querySelector("form")).toBeNull();
    const buttons = screen.getAllByRole("link", { name: "自動化・業務委託を相談する" });
    expect(buttons.map((link) => link.getAttribute("href"))).toEqual(Array(2).fill("/contact?category=automation"));
    expect(buttons.map((link) => link.dataset.inquiryPosition)).toEqual(["hero", "final"]);
    const hrefs = screen.getAllByRole("link", { name: /このテーマで相談/ }).map((link) => link.getAttribute("href"));
    expect(hrefs).toContain("/contact?category=automation&theme=csv-reporting");
    expect(hrefs).toContain("/contact?category=ai&theme=ai-utilization");
    expect(container.textContent).toContain("88,000円");
  });

  it("forwards the old consultation hash and offers a regular link as a fallback", () => {
    window.history.replaceState(null, "", "/services/automation#consult-form");
    render(<AutomationServiceContent />);
    if (PUBLIC_COMMERCE_PAUSED) {
      expect(replace).not.toHaveBeenCalled();
      expect(document.getElementById("consult-form")).toBeNull();
      return;
    }
    expect(replace).toHaveBeenCalledWith("/contact?category=automation");
    expect(document.getElementById("consult-form")?.getAttribute("href")).toBe("/contact?category=automation");
  });
});
