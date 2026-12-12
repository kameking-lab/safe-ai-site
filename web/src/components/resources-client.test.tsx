import { describe, it, expect } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

import { ResourcesClient } from "./resources-client";
import type { MhlwNotice } from "@/data/mhlw-notices";
import type { MhlwLeaflet } from "@/data/mhlw-leaflets";

// 厚労省一次資料DB(/resources)のフィルタ・検索・各エントリ操作の最小フィクスチャ
const notices: MhlwNotice[] = [
  {
    id: "n1",
    title: "熱中症防止対策ガイドラインの策定について",
    issuedDate: "2026-03-18",
    issuedDateRaw: "令和8年3月18日",
    noticeNumber: "基発0318第1号",
    issuer: "厚生労働省労働基準局長",
    bindingLevel: "indirect",
    sourceUrl: "https://example.com/notice/source",
    detailUrl: "https://example.com/notice/detail",
    pdfUrl: null,
    category: "heat-stroke",
    docType: "通達",
    lawRef: "安衛法第22条",
  },
];

const leaflets: MhlwLeaflet[] = [
  {
    id: "l1",
    title: "転倒防止対策について",
    publisher: "厚生労働省",
    publishedDate: null,
    publishedDateRaw: "令和7年",
    target: "employer",
    category: "fall",
    categoryLabel: "転倒",
    subCategory: null,
    languages: ["ja"],
    sourceUrl: "https://example.com/leaflet/source",
    pdfUrl: "https://example.com/leaflet/file.pdf",
    detailUrl: null,
    pageCount: 2,
  },
];

describe("/resources 厚労省一次資料DB 柱0 44pxタップ標的", () => {
  it("キーワード検索の入力が 44px タップ標的を満たす", () => {
    render(<ResourcesClient notices={notices} leaflets={leaflets} />);
    const input = screen.getByRole("searchbox", { name: "キーワード検索" });
    expect(input.className).toContain("min-h-[44px]");
  });

  it("カテゴリ・文書区分・発出年のフィルタselectが 44px タップ標的を満たす", () => {
    render(<ResourcesClient notices={notices} leaflets={leaflets} />);
    const selects = screen.getAllByRole("combobox");
    expect(selects.length).toBeGreaterThanOrEqual(3);
    for (const select of selects) {
      expect(select.className).toContain("min-h-[44px]");
    }
  });

  it("条件クリアボタンが 44px タップ標的を満たす", () => {
    render(<ResourcesClient notices={notices} leaflets={leaflets} />);
    const reset = screen.getByRole("button", { name: /条件クリア/ });
    expect(reset.className).toContain("min-h-[44px]");
  });

  it("通達エントリの掲載ページと出典一覧が 44px タップ標的を満たす", () => {
    render(<ResourcesClient notices={notices} leaflets={leaflets} />);
    const original = screen.getByRole("link", { name: "資料の掲載ページ" });
    expect(original.getAttribute("href")).toBe(notices[0].detailUrl);
    expect(original.className).toContain("min-h-[44px]");
    const back = screen.getByRole("link", { name: "出典一覧" });
    expect(back.getAttribute("href")).toBe(notices[0].sourceUrl);
    expect(back.className).toContain("min-h-[44px]");
  });

  it("リーフレットエントリのPDFリンク・一覧リンクが 44px タップ標的を満たす", async () => {
    render(<ResourcesClient notices={notices} leaflets={leaflets} />);
    // リーフレットタブへ切替
    screen.getByRole("tab", { name: /リーフレット/ }).click();
    const pdf = await screen.findByRole("link", { name: /PDFを開く（厚労省）/ });
    expect(pdf.className).toContain("min-h-[44px]");
    const list = screen.getByRole("link", { name: /^一覧$/ });
    expect(list.className).toContain("min-h-[44px]");
  });

  it("検索・カテゴリ・文書区分・発出年のラベルを入力へ関連付ける", () => {
    render(<ResourcesClient notices={notices} leaflets={leaflets} />);
    expect(screen.getByRole("searchbox", { name: "キーワード検索" })).toBeTruthy();
    expect(screen.getByRole("combobox", { name: "カテゴリ" })).toBeTruthy();
    expect(screen.getByRole("combobox", { name: "文書区分" })).toBeTruthy();
    expect(screen.getByRole("combobox", { name: "発出年" })).toBeTruthy();
  });

  it("タブとtabpanelを関連付け、矢印キーでも切り替えられる", () => {
    render(<ResourcesClient notices={notices} leaflets={leaflets} />);
    const noticeTab = screen.getByRole("tab", { name: /通達/ });
    const alertTab = screen.getByRole("tab", { name: /告示/ });
    const panel = screen.getByRole("tabpanel");

    expect(noticeTab.getAttribute("aria-controls")).toBe(panel.id);
    expect(panel.getAttribute("aria-labelledby")).toBe(noticeTab.id);
    fireEvent.keyDown(noticeTab, { key: "ArrowRight" });
    expect(alertTab.getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("tabpanel").getAttribute("aria-labelledby")).toBe(
      alertTab.id,
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "告示一覧" }),
    ).toBeTruthy();
  });

  it.each(["click", "keyboard"])("発出年をリーフレットの公開年に引き継がない（%s）", (method) => {
    render(<ResourcesClient notices={notices} leaflets={leaflets} />);
    const year = screen.getByRole("combobox", { name: "発出年" });
    fireEvent.change(year, { target: { value: notices[0].issuedDate!.slice(0, 4) } });
    if (method === "click") {
      fireEvent.click(screen.getByRole("tab", { name: /リーフレット/ }));
    } else {
      fireEvent.keyDown(screen.getByRole("tab", { name: /通達/ }), { key: "End" });
    }
    expect(screen.getByRole("heading", { name: leaflets[0].title })).toBeTruthy();
  });
});
