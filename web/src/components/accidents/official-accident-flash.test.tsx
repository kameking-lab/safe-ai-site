import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OfficialAccidentFlash } from "./official-accident-flash";

describe("OfficialAccidentFlash", () => {
  it("shows the latest official nationwide snapshot with its precise period", () => {
    render(<OfficialAccidentFlash />);

    expect(screen.getByRole("heading", { name: /令和8年9月速報/ })).toBeTruthy();
    const sources = within(screen.getByText("数え方と出典").closest("details")!);
    expect(sources.getByText(/発生期間：2026年1月1日〜2026-08-31/)).toBeTruthy();
    expect(sources.getByText(/報告締切：2026-09-07/)).toBeTruthy();
    expect(sources.getByText(/収録事例の年別推移に含めていません/)).toBeTruthy();
    expect(screen.getByText("365", { exact: false })).toBeTruthy();
    expect(screen.getByText("79,954", { exact: false })).toBeTruthy();
    expect(screen.getByText(/前年同期比 -55人/)).toBeTruthy();
  });

  it("links directly to both the source PDF and the rolling official page", () => {
    render(<OfficialAccidentFlash />);

    expect(screen.getByRole("link", { name: "2026年9月速報PDF", hidden: true }).getAttribute("href"))
      .toMatch(/\/dl\/26-09\.pdf$/);
    expect(screen.getByRole("link", { name: "厚労省の全国速報", hidden: true }).getAttribute("href"))
      .toMatch(/rousai-hassei\/$/);
  });
});
