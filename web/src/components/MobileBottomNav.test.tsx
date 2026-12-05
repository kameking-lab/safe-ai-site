import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { getMobilePrimaryItems, MobileBottomNav } from "./MobileBottomNav";

vi.mock("@/lib/track-events", () => ({ trackEvent: vi.fn() }));

describe("MobileBottomNav", () => {
  it("季節キャンペーンを置かず、主機能5操作を常時表示する", () => {
    render(<MobileBottomNav date={new Date("2026-07-29T03:00:00Z")} />);
    const nav = screen.getByRole("navigation", {
      name: "モバイル ボトムナビゲーション",
    });
    const links = Array.from(nav.querySelectorAll("a"));
    expect(links.map((link) => link.textContent)).toEqual([
      "ホーム",
      "物質の危険",
      "法律に質問",
      "教育・資格",
      "全機能",
    ]);
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "/",
      "/chemical-ra",
      "/chatbot",
      "/education-certification",
      "/features",
    ]);
    expect(nav.querySelectorAll("button")).toHaveLength(0);
    for (const link of links) {
      expect(link.className).toContain("tap-target");
    }
  });

  it("季節に関係なく化学物質RAを維持する", () => {
    const winter = getMobilePrimaryItems(
      new Date("2026-12-01T03:00:00Z"),
    );
    expect(winter.map((item) => item.label)).toEqual([
      "ホーム",
      "物質の危険",
      "法律に質問",
      "教育・資格",
      "全機能",
    ]);
    expect(winter[1]?.href).toBe("/chemical-ra");
    render(<MobileBottomNav date={new Date("2026-12-01T03:00:00Z")} />);
    expect(screen.getByRole("link", { name: "全機能" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "熱中症" })).toBeNull();
  });
});
