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
  it("見出しのすぐ下に一覧と絞り込みを置く", () => {
    expect(source).toMatch(/<h1[^>]*>新着を確認<\/h1>\s*<WhatsNewClient/);
    expect(source).not.toMatch(/TaskPageIntro|Mascot|新着一覧を見る/);
  });

  it("一覧の下の開閉欄に取得日、RSSと新着の数え方を残す", () => {
    const sources = source.slice(source.indexOf("<WhatsNewClient"));
    expect(sources).toContain("数え方と出典");
    expect(sources).toContain("前回閲覧以降、初回は直近30日");
    expect(sources).toContain("将来の施行日は対象外");
    expect(sources).toContain("e-Gov法令検索（現行法令）");
    expect(sources).toContain("法改正の最終取得");
    expect(sources).toContain("（RSS）");
  });

  it("e-Gov取込行だけ改正対象の法令名を見出しにし、詳細へのリンクを残す", async () => {
    const url = "https://laws.e-gov.go.jp/law/347M50002000036";
    const internalHref = "/laws#rev-lr-egov-347M50002000036-20261001";
    const shared = { date: "2000-10-01", summary: "最新改正の決まり文句", url };
    const items: NewsHubItem[] = [
      {
        ...shared,
        id: "news-law-lr-egov-347M50002000036-20261001",
        category: "law-revision",
        title: "有機溶剤中毒予防規則（関係省令の整備等に関する省令）",
        internalHref,
        revision: {
          targetTitle: "有機溶剤中毒予防規則",
          amendmentTitle: "関係省令の整備等に関する省令",
          publicationDate: "2000-05-26",
          enforcementDate: "2000-10-01",
        },
      },
      { ...shared, id: "news-law-manual", category: "law-revision", title: "手入力の法改正（要点）" },
      { ...shared, id: "news-notice-example", category: "notice", title: "通達（通知番号）" },
      { ...shared, id: "news-media-example", category: "media", title: "報道（補足）" },
    ];
    await act(async () => { render(createElement(WhatsNewClient, { items })); });
    const rows = within(document.querySelector<HTMLElement>("#news-list")!);
    const toggle = rows.getByRole("button", { name: /法改正.*施行日.*2000-10-01.*有機溶剤中毒予防規則/ });
    const organicSolvents = within(toggle.closest("li")!);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(organicSolvents.getByRole("link", { name: "有機溶剤中毒予防規則の公式原文" }).getAttribute("href")).toBe(url);
    expect(organicSolvents.queryByRole("link", { name: "サイト内で詳しく" })).toBeNull();
    expect(screen.queryByRole("status", { name: /いまの状態/ })).toBeNull();

    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(organicSolvents.getByText("2000-05-26")).toBeTruthy();
    expect(organicSolvents.getByText("関係省令の整備等に関する省令")).toBeTruthy();
    expect(organicSolvents.queryByText(shared.summary)).toBeNull();
    expect(organicSolvents.getByRole("link", { name: "公式原文" }).getAttribute("href")).toBe(url);
    expect(organicSolvents.getByRole("link", { name: "サイト内で詳しく" }).getAttribute("href")).toBe(internalHref);

    fireEvent.click(toggle);
    expect(organicSolvents.queryByRole("link", { name: "サイト内で詳しく" })).toBeNull();

    fireEvent.click(within(screen.getByRole("group", { name: "カテゴリフィルタ" })).getByRole("button", { name: "法改正" }));
    expect(rows.getAllByRole("button")).toHaveLength(2);
  });
});
