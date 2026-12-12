import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import SiteMapPage from "@/app/(main)/site-map/page";
import MainNotFound from "@/app/(main)/not-found";
import sitemap from "@/app/sitemap";
import { SITE_URL } from "@/lib/seo-metadata";
import { Breadcrumb } from "./breadcrumb";
import { PageJsonLd } from "./page-json-ld";
import { publicRelatedLinks } from "./related-links";

describe("公開ページへの導線", () => {
  it("目的別のリンクは検索画面を除きXMLにも存在し、重複しない", () => {
    const { container } = render(<SiteMapPage />);
    const urls = sitemap().map((item) => item.url);
    expect(urls).toContain(`${SITE_URL}/site-map`);
    const paths = Array.from(container.querySelectorAll("a"), (link) => link.pathname);
    expect(paths).toContain("/search");
    expect(container.querySelector('a[href="/ky-examples"]')?.textContent).toContain("KYの学習例（架空・未監修）");
    expect(paths.length).toBeGreaterThan(25);
    expect(new Set(paths).size).toBe(paths.length);
    for (const path of paths.filter((path) => path !== "/search")) {
      expect(urls).toContain(`${SITE_URL}${path}`);
    }
  });

  it("サイト内404でも検索と目的別一覧に戻れる", () => {
    const { container } = render(<MainNotFound />);
    const paths = Array.from(container.querySelectorAll("a"), (link) => link.pathname);
    expect(paths).toEqual(expect.arrayContaining(["/search", "/site-map", "/ky", "/"]));
    expect(paths).not.toContain("/e-learning");
    expect(container.querySelector("main")).toBeNull();
  });

  it("非公開・停止中・自己参照・重複を除き関連順を保つ", () => {
    const links = ["/faq/?q=x", "/equipment/a", "/laws", "/risk", "/laws", "/ky#form", "//example.org"].map((href) => ({ href }));
    expect(publicRelatedLinks(links, "/ky")).toEqual([links[2], links[3]]);
  });

  it("親見出しにリンクがない場合も現在地は末尾のみ", () => {
    const { container } = render(<Breadcrumb items={[{ name: "資料" }, { name: "詳細" }]} />);
    const current = container.querySelectorAll('[aria-current="page"]');
    expect(current).toHaveLength(1);
    expect(current[0].textContent).toBe("詳細");
  });

  it("相対URLの親を残し、ホーム・現在地の重複をJSON-LDと画面の両方で防ぐ", () => {
    const { container } = render(<PageJsonLd name="資料" path="/about/quality" description="品質" breadcrumbs={[
      { name: "運営情報", url: "/about" }, { name: "運営情報", url: `${SITE_URL}/about` },
      { name: "情報品質", url: "/about/quality" },
    ]} />);
    const [, list] = JSON.parse(container.querySelector("script")!.textContent!);
    expect(list.itemListElement.map((item: { item: string }) => item.item)).toEqual([SITE_URL, `${SITE_URL}/about`, `${SITE_URL}/about/quality`]);
    expect(container.querySelectorAll("a")).toHaveLength(2);
    expect(container.querySelector('[aria-current="page"]')?.textContent).toBe("情報品質");
  });

  it("ホーム自身にはパンくずを重ねない", () => {
    const { container } = render(<PageJsonLd name="ホーム" path="/" description="案内" />);
    expect(container.querySelector("nav")).toBeNull();
    expect(container.querySelector("script")?.textContent).not.toContain("BreadcrumbList");
  });
});
