import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import type { NewsHubItem } from "@/lib/news-hub-types";
import { WhatsNewClient } from "./whats-new-client";

const source = readFileSync(
  resolve(process.cwd(), "src/app/(main)/whats-new/page.tsx"),
  "utf8",
);

describe("/whats-new compact news entry", () => {
  it("短いH1と1主操作を新着フィードの前に置く", () => {
    const introStart = source.indexOf("<TaskPageIntro");
    const feedStart = source.indexOf("<WhatsNewClient");

    expect(introStart).toBeGreaterThanOrEqual(0);
    expect(feedStart).toBeGreaterThan(introStart);
    expect(source).toContain('title="新着を確認"');
    expect(source).toContain('href: "#news-list"');
    expect(source).toContain('label: "新着一覧を見る"');
    expect(source).toContain('id="news-list"');
  });

  it("チワワ案内役と公式確認・購読情報を残す", () => {
    expect(source).toContain('variant="news-read"');
    expect(source).toContain('alt="新着情報を調べるチワワ案内役"');
    expect(source).toContain("サイト解説と公式原文を分けて表示します");
    expect(source).toContain(
      'summary="RSS購読・メール通知・関連ページ・データ取得日"',
    );
  });

  it("e-Gov取込行だけ改正対象の法令名を見出しにし、詳細へのリンクを残す", async () => {
    const url = "https://laws.e-gov.go.jp/law/347M50002000036";
    const internalHref = "/laws#rev-lr-egov-347M50002000036-20261001";
    const shared = { date: "2026-10-01", summary: "改正の要点", url };
    const items: NewsHubItem[] = [
      { ...shared, id: "news-law-lr-egov-347M50002000036-20261001", category: "law-revision", title: "有機溶剤中毒予防規則（関係省令の整備等に関する省令）", internalHref },
      { ...shared, id: "news-law-lr-egov-347M50002000032-20261001", category: "law-revision", title: "労働安全衛生規則（関係省令の整備等に関する省令）" },
      { ...shared, id: "news-law-manual", category: "law-revision", title: "手入力の法改正（要点）" },
      { ...shared, id: "news-notice-example", category: "notice", title: "通達（通知番号）" },
      { ...shared, id: "news-media-example", category: "media", title: "報道（補足）" },
    ];
    await act(async () => { render(createElement(WhatsNewClient, { items })); });
    const rows = within(document.querySelector<HTMLElement>("#news-list")!);
    expect(rows.getAllByRole("heading").map((heading) => heading.textContent)).toEqual([
      "有機溶剤中毒予防規則",
      "労働安全衛生規則",
      "手入力の法改正（要点）",
      "通達（通知番号）",
      "報道（補足）",
    ]);
    const organicSolvents = within(rows.getByRole("heading", { name: "有機溶剤中毒予防規則" }).closest("li")!);
    expect(organicSolvents.getByRole("link", { name: /公式情報を見る/ }).getAttribute("href")).toBe(url);
    expect(organicSolvents.getByRole("link", { name: /サイト内で詳しく/ }).getAttribute("href")).toBe(internalHref);

    fireEvent.click(screen.getByRole("button", { name: "法改正" }));
    expect(rows.getAllByRole("heading")).toHaveLength(3);
  });
});
