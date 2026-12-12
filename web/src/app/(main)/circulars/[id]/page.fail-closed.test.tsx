import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mhlwNotices } from "@/data/mhlw-notices";
import { publicMhlwNotices } from "@/data/public-mhlw-notices";
import { searchRelevantNotices } from "@/lib/notice-search";
import { buildSearchIndex } from "@/lib/search-index";
import { GET as getCircularSitemap } from "@/app/sitemap-circulars.xml/route";

vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
  }),
}));

import CircularDetailPage, {
  dynamicParams,
  generateMetadata,
  generateStaticParams,
} from "./page";

const QUARANTINED_IDS = ["mhlw-notice-0870", "mhlw-notice-0969", "mhlw-notice-1069"];

describe("quarantined circular hard 404 boundary", () => {
  beforeEach(() => vi.clearAllMocks());

  it("disables dynamic params and emits only public static params", () => {
    expect(dynamicParams).toBe(false);
    const ids = new Set(generateStaticParams().map(({ id }) => id));
    for (const id of QUARANTINED_IDS) expect(ids.has(id)).toBe(false);
    expect(ids.size).toBe(publicMhlwNotices.length);
  });

  it.each(QUARANTINED_IDS)("returns notFound for direct URL data resolution: %s", async (id) => {
    await expect(CircularDetailPage({ params: Promise.resolve({ id }) })).rejects.toThrow(
      "NEXT_HTTP_ERROR_FALLBACK;404",
    );
  });

  it.each(QUARANTINED_IDS)("returns notFound before metadata or JSON-LD can expose data: %s", async (id) => {
    await expect(generateMetadata({ params: Promise.resolve({ id }) })).rejects.toThrow(
      "NEXT_HTTP_ERROR_FALLBACK;404",
    );
  });

  it("renders a transparent secondary-index detail but emits no LegalDocument JSON-LD", async () => {
    const notice = publicMhlwNotices[0];
    render(await CircularDetailPage({ params: Promise.resolve({ id: notice.id }) }));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain(notice.title);
    expect(document.querySelector('script[type="application/ld+json"]')).toBeNull();
    const metadata = await generateMetadata({
      params: Promise.resolve({ id: notice.id }),
    });
    expect(metadata.robots).toEqual({ index: false, follow: true });
  });

  it.each([
    ["文書番号あり", publicMhlwNotices.find((item) => item.noticeNumber && !item.pdfUrl)],
    ["文書番号なし", publicMhlwNotices.find((item) => !item.noticeNumber)],
    ["収録先がPDF", publicMhlwNotices.find((item) => item.detailUrl === item.pdfUrl)],
  ] as const)("二次資料を公式原文と区別し、出典を重複させない（%s）", async (_, notice) => {
    if (!notice) throw new Error("対象の収録資料が見つかりません");
    const params = Promise.resolve({ id: notice.id });
    const { container } = render(await CircularDetailPage({ params }));
    expect(screen.getByText("二次資料・原文未照合")).toBeTruthy();
    expect(screen.queryByRole("link", { name: /公式/ })).toBeNull();
    for (const url of new Set([notice.detailUrl, notice.sourceUrl, notice.pdfUrl])) {
      if (url) expect(container.querySelectorAll(`a[href="${url}"]`)).toHaveLength(1);
    }
    const guidance = notice.noticeNumber ? "文書番号で検索" : "標題の一部で検索";
    expect(screen.getByText(guidance, { exact: false })).toBeTruthy();
    if (notice.pdfUrl) {
      expect(screen.getByRole("link", { name: /PDF/ }).getAttribute("href")).toBe(notice.pdfUrl);
    }
    const metadata = await generateMetadata({ params });
    expect(metadata.description).toContain("発出元の原文との一致は未確認");
    expect(metadata.description).not.toMatch(/一次資料リンク|推奨保護具/);
    expect(metadata.robots).toEqual({ index: false, follow: true });
  });

  it("個別照合済みの基発0520第6号は公式PDFと照合範囲を示してindex可能にする", async () => {
    const id = "mhlw-notice-0014";
    render(await CircularDetailPage({ params: Promise.resolve({ id }) }));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain(
      "労働安全衛生規則の一部を改正する省令の施行等について",
    );
    expect(screen.getByText("一次資料照合済み")).not.toBeNull();
    expect(screen.getByText("2026-08-02 独立一次資料照合")).not.toBeNull();
    expect(screen.getByText("専門・法務監修は未実施")).not.toBeNull();
    expect(
      document.querySelector('[data-evidence-verification="primarySourceMatched"]'),
    ).not.toBeNull();
    const notice = publicMhlwNotices.find((item) => item.id === id)!;
    for (const url of [notice.detailUrl, notice.pdfUrl]) {
      expect(document.querySelectorAll(`a[href="${url}"]`)).toHaveLength(1);
    }
    const pdfLinks = screen.getAllByRole("link", { name: /公式PDF/ });
    expect(
      pdfLinks.some(
        (link) =>
          link.getAttribute("href") ===
          "https://www.mhlw.go.jp/content/11303000/001490911.pdf",
      ),
    ).toBe(true);
    const metadata = await generateMetadata({ params: Promise.resolve({ id }) });
    expect(metadata.robots).toEqual({ index: true, follow: true });
  });

  it("excludes quarantine IDs from sitemap, global search, and notice RAG", async () => {
    const sitemap = await (await getCircularSitemap()).text();
    const searchIndex = await buildSearchIndex();
    for (const id of QUARANTINED_IDS) {
      const record = mhlwNotices.find((notice) => notice.id === id);
      expect(record).toBeDefined();
      expect(sitemap).not.toContain(`/circulars/${id}`);
      expect(searchIndex.some((item) => item.url === `/circulars/${id}`)).toBe(false);
      expect(searchRelevantNotices(record?.title ?? "", 500).some((hit) => hit.id === id)).toBe(false);
    }
  });
});
