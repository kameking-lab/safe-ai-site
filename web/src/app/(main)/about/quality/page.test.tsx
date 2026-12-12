import { render, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { getPublicSourceRegistry } from "@/data/source-registry";
import { getInquiryPrefill } from "@/lib/inquiry/topics";
import QualityPage from "./page";

it("編集方針から出典と訂正履歴を参照でき、訂正用の問い合わせが選択される", () => {
  const { container } = render(<QualityPage />);
  const menu = within(container).getByRole("navigation", { name: "編集方針の関連情報" });
  const href = (name: string) => within(menu).getByRole("link", { name }).getAttribute("href")!;
  expect(href("データの出典")).toBe("/about/data-sources");
  expect(container.querySelector(href("訂正履歴"))?.textContent).toContain("訂正履歴");
  const url = new URL(href("掲載内容の訂正を依頼"), "https://example.invalid");
  expect(url.pathname).toBe("/contact");
  expect(getInquiryPrefill(Object.fromEntries(url.searchParams))).toMatchObject({
    category: "feedback",
    topic: "data-correction",
  });
});

it("出典一覧には取得日と内容確認日の両方を含む最新日を表示する", () => {
  const { container } = render(<QualityPage />);
  const date = container.querySelector<HTMLTimeElement>('section[aria-labelledby="registry-status-title"] time')?.dateTime;
  const dates = getPublicSourceRegistry().flatMap(({ retrievedAt, verifiedAt }) =>
    verifiedAt ? [retrievedAt, verifiedAt] : [retrievedAt],
  );
  expect(dates).toContain(date);
  expect(dates.every((value) => value <= date!)).toBe(true);
});
