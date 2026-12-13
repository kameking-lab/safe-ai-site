import { act, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { HomeLatestAccidentNews } from "@/lib/home/home-accident-server";
import { HOME_FEATURED_LAW_REFORM } from "@/lib/home/effect-first-data";
import { HomeLP } from "./home-lp";

const unavailable: HomeLatestAccidentNews = {
  status: "unavailable", checkedAt: "2026-10-08T00:00:00Z", items: [],
  sourceLabel: "報道RSS", sourceUrl: "https://news.google.com/", message: "未取得",
};

describe("朝礼から始められるトップ", () => {
  it("報道の取得中もKYと速報一覧を使え、取得後もリンクのフォーカスを保つ", async () => {
    const pending = Promise.withResolvers<HomeLatestAccidentNews>();
    await act(async () => {
      render(<HomeLP latestNews={pending.promise} />);
    });
    expect(screen.getByRole("status").textContent).toContain("「事故速報」からご確認ください");
    expect(screen.getByRole("link", { name: "文章から" }).getAttribute("href")).toBe("/ky?mode=text");
    const link = screen.getByRole("link", { name: "事故速報" });
    link.focus();
    expect(link.getAttribute("href")).toBe("/accident-news");
    const images = document.querySelectorAll<HTMLImageElement>("[data-home-lp] img");
    expect(images).toHaveLength(5);
    for (const image of images) {
      expect(image.sizes).toMatch(/px, [0-9]+px$/);
      expect(image.width * image.height).toBeGreaterThan(0);
    }
    await act(async () => {
      pending.resolve(unavailable);
      await pending.promise;
    });
    expect(await screen.findByText("直近の報道を取得できませんでした。")).toBeTruthy();
    expect(screen.queryByRole("status")).toBeNull();
    expect(document.activeElement).toBe(link);
  });

  it("3つの入力方法と今日の安全を先に置き、既存の横断検索に送る", () => {
    const { container } = render(<HomeLP latestNews={unavailable} />);
    expect(screen.getByRole("heading", { level: 1, name: "朝礼・作業前" })).toBeTruthy();
    expect(within(screen.getByRole("navigation", { name: "KYを作る" }))
      .getAllByRole("link").map((link) => link.getAttribute("href")))
      .toEqual(["/ky?mode=photo", "/ky?mode=text", "/ky?mode=voice"]);
    expect(screen.getByRole("link", { name: /今日の安全/ }).getAttribute("href")).toBe("/risk");
    const search = screen.getByRole("search", { name: "調べる" });
    expect(search.getAttribute("action")).toBe("/search");
    expect(within(search).getByRole("searchbox").getAttribute("name")).toBe("q");
    const note = within(search).getByRole("searchbox").getAttribute("aria-describedby");
    expect(document.getElementById(note ?? "")?.textContent).toContain("検索語はURLに残ります");
    const mainLinks = within(screen.getByRole("navigation", { name: "主な機能" })).getAllByRole("link");
    expect(mainLinks.map((link) => link.getAttribute("href"))).toEqual(["/chatbot", "/chemical-ra", "/fatal-accidents"]);
    const articles = container.querySelectorAll("[data-lp-news]");
    expect([...articles].map((article) => article.getAttribute("data-lp-news"))).toEqual(["accident", "law"]);
    expect(screen.getByRole("link", { name: "一次資料あり" }).getAttribute("href")).toBe(HOME_FEATURED_LAW_REFORM.sourceUrl);
    expect(within(screen.getByRole("navigation", { name: "現場の安全ガイド" })).getAllByRole("link")).toHaveLength(3);
    expect(screen.getByRole("link", { name: "すべての機能を見る" }).getAttribute("href")).toBe("/features");
  });

  it("最新の事故報道1件に日付・媒体・確認状況を添える", () => {
    const report = { id: "fixture", publicId: "public-fixture", title: "既存報道の見出し", href: "https://example.com/report", publishedAt: "2026-10-08T00:00:00Z", publisher: "報道媒体", industry: "業種未確認", accidentType: "事故型未確認", contextAccidentType: "unknown", contextWorkCategory: "unknown", summary: "", measure: "", verification: "reported-unverified" } as const;
    render(<HomeLP latestNews={{ ...unavailable, status: "live", items: [report, { ...report, title: "二番目の報道" }] }} />);
    expect(screen.getByRole("link", { name: report.title }).getAttribute("href")).toBe(report.href);
    expect(screen.queryByText("二番目の報道")).toBeNull();
    expect(screen.getByText("原因未確認")).toBeTruthy();
    expect(screen.getByText("報道媒体")).toBeTruthy();
    expect(screen.getByText("2026/10/8").getAttribute("datetime")).toBe(report.publishedAt);
  });

  it("対象読者と朝礼の例を示し、役割別のページへ案内する", () => {
    render(<HomeLP latestNews={unavailable} />);
    expect(screen.getByText(/職長・作業者・安全衛生担当者/)).toBeTruthy();
    expect(screen.getByText(/危険予知（KY）用紙を作成/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "朝礼の準備に進む" }).getAttribute("href")).toBe("/quick");
    const roles = within(screen.getByRole("navigation", { name: "役割から探す" }));
    expect(roles.getAllByRole("link").map((link) => link.getAttribute("href")))
      .toEqual(["/for/construction", "/for/solo", "/for/manager", "/for/consultant"]);
    expect(screen.getByText(/事故の有無は判断できません/)).toBeTruthy();
  });
});

it("条件に合う記事がないときはトップでも見出しの取得失敗と区別する", () => {
  const { container } = render(<HomeLP latestNews={{ ...unavailable, emptyReason: "no-match" }} />);
  const card = container.querySelector('[data-lp-news="accident"]');
  expect(card?.textContent).toContain("掲載条件に合う記事を取得できませんでした。");
  expect(card?.textContent).toContain("事故の有無は判断できません。");
});
