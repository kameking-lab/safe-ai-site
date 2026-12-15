import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import FallPreventionSeminarPage, { generateMetadata } from "./page";

vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => undefined);

describe("/training/safety-seminars/fall-prevention", () => {
  it("H1、20枚、注意、ダウンロード、テーマ付きの相談CTAをSSR表示する", () => {
    const { container } = render(<FallPreventionSeminarPage />);
    expect(container.querySelector("main")).toBeNull();
    expect(screen.getByRole("heading", { level: 1, name: /墜落・転落防止と/u })).toBeTruthy();
    expect(screen.getAllByText(/法定の特別教育等を代替/u).length).toBeGreaterThan(0);
    expect(screen.getByText("20枚")).toBeTruthy();
    expect(screen.getByRole("link", { name: "編集可能PowerPoint" }).getAttribute("href")).toMatch(/\.pptx$/u);
    expect(screen.getByRole("link", { name: "投影・印刷用PDF" }).getAttribute("href")).toMatch(/\.pdf$/u);
    fireEvent.click(screen.getByText("講師・配布用の補助資料を開く（5点）"));
    expect(screen.getByRole("link", { name: "参加者配布用1枚資料" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "5問クイズ・解答解説" })).toBeTruthy();
    const custom = container.querySelector("#customize-title")?.closest("section");
    expect(custom && [...custom.querySelectorAll("a")].map((link) => link.getAttribute("href"))).toEqual(PUBLIC_COMMERCE_PAUSED ? undefined : [
      "/contact?category=training&theme=fall-prevention",
      "/contact?category=automation&theme=manuals",
    ]);
    expect(container.textContent).toContain("LearningResource");
  });

  it("self canonicalで、query付き表示だけnoindexにする", async () => {
    const canonical = await generateMetadata({ searchParams: Promise.resolve({}) });
    const queried = await generateMetadata({ searchParams: Promise.resolve({ slide: "3" }) });
    expect(canonical.alternates?.canonical).toBe("https://www.anzen-ai-portal.jp/training/safety-seminars/fall-prevention");
    expect(canonical.robots).toEqual({ index: true, follow: true });
    expect(queried.robots).toEqual({ index: false, follow: true });
  });
});
