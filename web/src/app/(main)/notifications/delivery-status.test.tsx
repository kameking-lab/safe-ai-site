import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import NewsletterPage, { metadata as newsletter } from "../newsletter/page";
import NotificationsPage, { metadata as notifications } from "./page";

describe("メール受付停止中の公開表示", () => {
  it.each([
    ["/newsletter", NewsletterPage, newsletter, "/notifications"],
    ["/notifications", NotificationsPage, notifications, "/feed/news.xml"],
  ] as const)("%s の見出し・共有文・構造化データが受付状況と一致する", (_, Page, metadata, href) => {
    const html = renderToStaticMarkup(<Page />);
    const doc = new DOMParser().parseFromString(html, "text/html");
    expect(metadata.title).toContain("一時停止");
    expect(metadata.description).toContain("一時停止");
    for (const social of [metadata.openGraph, metadata.twitter]) {
      expect(social).toMatchObject({ title: metadata.title, description: metadata.description });
    }
    expect(doc.querySelector("h1")?.textContent).toBe(metadata.title);
    expect(doc.querySelector('script[type="application/ld+json"]')?.textContent).toContain(metadata.title);
    expect(doc.querySelector('input[type="email"]')).toBeNull();
    expect(doc.querySelector(`a[href="${href}"]`)).not.toBeNull();
  });
});
