import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HomeLP } from "./home-lp";
import type { HomeLatestAccidentNews } from "@/lib/home/home-accident-server";
import type { AutomationConsultAvailability } from "@/lib/automation-consult/availability";

const unavailable: HomeLatestAccidentNews = { status: "unavailable", checkedAt: "2026-10-08T00:00:00Z", items: [], sourceLabel: "報道RSS", sourceUrl: "https://news.google.com/", message: "未取得" };
const paused: AutomationConsultAvailability = { status: "paused", accepting: false, webFormEnabled: false, contactMode: null, intakeMode: null, retentionDays: null, label: "受付停止中", message: "停止中" };

describe("the approved homepage LP", () => {
  it("keeps immediate tools and the project link readable without a form or interaction", () => {
    const { container } = render(<HomeLP availability={paused} latestNews={unavailable} />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "現場の道具" })).toBeTruthy();
    expect(within(screen.getByRole("navigation", { name: "主な機能" })).getAllByRole("link").map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["写真から危険予知を作る無料は1日1回・ログインが必要", "/ky/photo"],
      ["法律をAIに聞く", "/chatbot"], ["化学物質の危険を調べる", "/chemical-ra"],
      ["事故の例をさがす", "/fatal-accidents"], ["法改正を見る", "/laws"],
    ]);
    const shift = screen.getByRole("navigation", { name: "朝礼・作業前" });
    expect(within(shift).getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
      "/ky/paper", "/risk", "/heat-illness-prevention", "/signage",
    ]);
    expect(shift.compareDocumentPosition(screen.getByRole("navigation", { name: "資料・検索" }))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(container.querySelectorAll('[data-primary-action="true"]')).toHaveLength(1);
    expect(container.textContent).toContain("初回30分の相談は無料。業務自動化は税込33,000円から。");
    expect(screen.getByRole("link", { name: "このサイトについて" }).getAttribute("href")).toBe("/about/project-story");
    const guides = screen.getByRole("navigation", { name: "現場の安全ガイド" });
    expect(within(guides).getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
      "/guides/ky-sheet", "/guides/chemical-ra-create-simple", "/guides/safety-signage",
    ]);
    expect(container.querySelector("form")).toBeNull();
    expect(container.querySelector('[href*="apps.apple.com"]')).toBeNull();
    expect(container.querySelectorAll('[data-lp-news="law"]')).toHaveLength(1);
    expect(container.querySelectorAll('[data-lp-news="accident"]')).toHaveLength(1);
    expect(container.textContent).toContain("事故がなかったことを示すものではありません");
  });

  it.each([
    [paused, "/services/automation", "料金・受付状況を見る"],
    [{ ...paused, status: "mail_available", accepting: true, contactMode: "mail_client", label: "メール相談受付中" }, "/contact/automation-email", "自動化について相談する"],
    [{ ...paused, status: "available", accepting: true, webFormEnabled: true, contactMode: "web_form", intakeMode: "email", label: "Webフォーム受付中" }, "/services/automation#consult-form", "自動化について相談する"],
  ] as const)("routes consultation according to the existing actual availability", (availability, href, label) => {
    render(<HomeLP availability={availability} latestNews={unavailable} />);
    expect(screen.getByRole("link", { name: label }).getAttribute("href")).toBe(href);
  });

  it("shows only the first current report with its source and unresolved verification", () => {
    const report = { id: "fixture", publicId: "public-fixture", title: "既存報道の見出し", href: "https://example.com/report", publishedAt: "2026-10-08T00:00:00Z", publisher: "報道媒体", industry: "業種未確認", accidentType: "事故型未確認", contextAccidentType: "unknown", contextWorkCategory: "unknown", summary: "", measure: "", verification: "reported-unverified" } as const;
    render(<HomeLP availability={paused} latestNews={{ ...unavailable, status: "live", items: [report, { ...report, title: "二番目の報道" }] }} />);
    expect(screen.getByRole("link", { name: "既存報道の見出し" }).getAttribute("href")).toBe(report.href);
    expect(screen.queryByText("二番目の報道")).toBeNull();
    expect(screen.getByText(/報道見出し・原因未確認/)).toBeTruthy();
  });

});
