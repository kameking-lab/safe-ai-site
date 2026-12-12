import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import NewsletterPage, { metadata as newsletter } from "../newsletter/page";
import NotificationsPage, { metadata as notifications } from "./page";

describe("新規登録フォームを設置しないページの公開表示", () => {
  it.each([
    ["/newsletter", NewsletterPage, newsletter, "/notifications"],
    ["/notifications", NotificationsPage, notifications, "/feed/news.xml"],
  ] as const)("%s の見出し・共有文・構造化データが画面の機能と一致する", (_, Page, metadata, href) => {
    const html = renderToStaticMarkup(<Page />);
    const doc = new DOMParser().parseFromString(html, "text/html");
    expect(metadata.robots).toMatchObject({ index: false, follow: true });
    expect(metadata.title).toContain("RSS");
    expect(metadata.description).toContain("このページでは");
    expect(metadata.description).toContain("新規登録はできません");
    expect(html).not.toMatch(/運用確認中|一時停止|確認しています|端末通知の設定/);
    expect(doc.querySelector("form, select, [role=switch]")).toBeNull();
    for (const social of [metadata.openGraph, metadata.twitter]) {
      expect(social).toMatchObject({ title: metadata.title, description: metadata.description });
    }
    expect(doc.querySelector("h1")?.textContent).toBe(metadata.title);
    expect(doc.querySelector('script[type="application/ld+json"]')?.textContent).toContain(metadata.title);
    expect(doc.querySelector('input[type="email"]')).toBeNull();
    expect(doc.querySelector(`a[href="${href}"]`)).not.toBeNull();
  });
  it("通知ページからサイネージと各フィードに直接進める", () => {
    const html = renderToStaticMarkup(<NotificationsPage />);
    for (const href of ["/signage", "/feed/news.xml", "/feed/law-revisions.xml", "/feed/weather-alerts.xml", "/feed/serious-cases.xml"]) {
      expect(html).toContain(`href="${href}"`);
    }
  });
});
