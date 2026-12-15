import { isCommercePausedPath, PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import { describe, it, expect } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { LanguageProvider } from "@/contexts/language-context";
import { FeaturesIndexClient } from "./features-index-client";
import { FEATURE_PORTFOLIO } from "@/config/feature-portfolio";

const VISIBLE_FEATURES = FEATURE_PORTFOLIO.filter(
  (feature) => feature.tier !== 4 && feature.searchable && !isCommercePausedPath(feature.route),
);

function renderClient() {
  return render(
    <LanguageProvider>
      <FeaturesIndexClient />
    </LanguageProvider>,
  );
}

describe("/features 機能一覧クライアント", () => {
  it("ヒーロー見出しを描画", () => {
    renderClient();
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "全機能",
      }),
    ).toBeDefined();
  });

  it("Tier 1〜3の公開入口を描画し、Tier 4を主力一覧へ混ぜない", () => {
    renderClient();
    const links = [
      ...screen.getAllByText("機能を開く"),
      ...screen.getAllByText("サンプルを確認"),
    ];
    expect(links).toHaveLength(VISIBLE_FEATURES.length);
    expect(screen.queryByText("外部API")).toBeNull();
  });

  it("Tierフィルタが44pxタップ標的とpressed状態を持つ", () => {
    renderClient();
    const allBtn = screen.getByRole("button", {
      name: "すべて",
    });
    expect(allBtn.className).toContain("portal-button-secondary");
    expect(allBtn.className).toContain("items-center");
    expect(allBtn.getAttribute("aria-pressed")).toBe("true");
  });

  it("機能リンクは44px以上のタップ標的を維持する", () => {
    renderClient();
    const tryLink = screen.getAllByText("機能を開く")[0]?.closest("a");
    expect(tryLink?.className).toContain("min-h-11");
  });

  it("主力・実務・サンプルを見分けられ、Safety Labsへ移動できる", () => {
    renderClient();
    const group = within(screen.getByRole("group", { name: "機能区分" }));
    expect(group.getAllByRole("button")).toHaveLength(4);
    const primary = group.getByRole("button", { name: "主な機能" });
    fireEvent.click(primary);
    expect(primary.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getAllByText("機能を開く")).toHaveLength(VISIBLE_FEATURES.filter((item) => item.tier === 1).length);
    expect(screen.queryByText("サンプルを確認")).toBeNull();
    expect(
      screen
        .queryByRole("link", { name: "自動化の例" })
        ?.getAttribute("href"),
    ).toBe(PUBLIC_COMMERCE_PAUSED ? undefined : "/automation-examples");
  });

  it("安全研修・AI実務研修・低リスク建設計算へ直接移動できる", () => {
    renderClient();
    for (const [name, href] of [
      ["安全研修", "/training/safety-seminars"],
      ["AI実務研修", "/training/ai-seminars"],
      ["建設計算ツール", "/tools/construction-calculators"],
    ] as const) {
      expect(screen.getByRole("link", { name }).getAttribute("href")).toBe(href);
    }
    expect(
      screen.queryByRole("link", { name: /建設計算（現場計算機ポータル）/u }),
    ).toBeNull();
  });

  it("全角英字と複数語で絞り込み、区分との組み合わせで0件になっても戻れる", () => {
    renderClient();
    const input = screen.getByRole("searchbox", { name: "機能名・目的で絞り込む" });
    fireEvent.change(input, { target: { value: " 安衛法ａｉ　条文 " } });
    expect(screen.getByRole("link", { name: /安衛法.*機能を開く/ }).getAttribute("href")).toBe("/chatbot");
    fireEvent.click(screen.getByRole("button", { name: PUBLIC_COMMERCE_PAUSED ? "サンプル" : "自動化の例" }));
    expect(screen.getByRole("status").textContent).toBe("0件を表示");
    fireEvent.click(screen.getByRole("button", { name: "絞り込みを解除" }));
    expect(document.activeElement).toBe(input);
    const list = within(screen.getByRole("region", { name: "機能一覧" }));
    const shortcuts = within(list.getByRole("navigation", { name: "研修・実務ツール" }));
    expect(shortcuts.getAllByRole("link")).toHaveLength(5);
    expect(list.getAllByRole("listitem")).toHaveLength(VISIBLE_FEATURES.length);
    expect(list.getByRole("status").textContent).toBe(`${VISIBLE_FEATURES.length + 5}件を表示`);
  });
});
