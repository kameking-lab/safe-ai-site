import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ArticlesIndexPage from "./page";

describe("解説記事一覧の公開導線", () => {
  it("編集・データ更新と人手による本文の確認を分けて説明する", () => {
    render(<ArticlesIndexPage />);
    const dates = screen.getByText("記事の日付はどれを見ればよい？").closest("details");
    expect(dates?.textContent).toContain("編集やデータの更新");
    expect(dates?.textContent).toContain("人手内容確認");
    expect(dates?.textContent).toContain("公式URL取得確認");
  });

  it("既存のガイド3本へ案内する", () => {
    render(<ArticlesIndexPage />);
    const guides = screen.getByRole("navigation", { name: "現場の安全ガイド" });

    expect(within(guides).getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
      "/guides/ky-sheet",
      "/guides/chemical-ra-create-simple",
      "/guides/safety-signage",
    ]);
  });
});
