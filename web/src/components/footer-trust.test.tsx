import { render, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Footer, StandaloneFooter } from "./footer";

const destinations = [
  ["運営者情報", "/about/operator"],
  ["お問い合わせ", "/contact"],
  ["プライバシーポリシー", "/privacy"],
  ["免責事項・ご利用上の注意", "/about/usage-notes"],
  ["編集方針・情報品質", "/about/quality"],
] as const;

describe("運営・規約への導線", () => {
  it("トップ・通常・専用画面の各ナビゲーションから同じ5項目に直接移動できる", () => {
    const { container } = render(<><Footer /><StandaloneFooter /></>);
    const menus = container.querySelectorAll<HTMLElement>('nav[aria-label="運営・規約"]');
    expect(menus).toHaveLength(3);
    for (const menu of menus) {
      for (const [name, path] of destinations) {
        const link = within(menu).getByRole("link", { name, hidden: true });
        expect(link.getAttribute("href")).toBe(path);
      }
    }
  });
});
