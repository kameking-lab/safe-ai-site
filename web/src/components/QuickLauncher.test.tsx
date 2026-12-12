import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { permanentRedirect } from "next/navigation";
import FullHarnessPage from "@/app/(main)/education/tokubetsu/fullharness/page";
import { QuickLauncher } from "./QuickLauncher";

vi.mock("next/navigation", () => ({ permanentRedirect: vi.fn() }));

describe("QuickLauncher", () => {
  it("熱中症WBGTショートカットは実在するWBGT計算機ハブへリンクする（/educationへの誤配線を回帰防止）", () => {
    render(<QuickLauncher />);
    const link = screen.getByRole("link", { name: /熱中症WBGT/ });
    expect(link.getAttribute("href")).toBe("/heat-illness-prevention");
  });

  it("旧フルハーネスURLの転送先に合わせて安全衛生教育と表示する", () => {
    render(<QuickLauncher />);
    const link = screen.getByRole("link", { name: "安全衛生教育" });
    expect(link.getAttribute("href")).toBe("/education/tokubetsu/fullharness");
    FullHarnessPage();
    expect(permanentRedirect).toHaveBeenCalledWith("/education");
  });

  it("ショートカットのリンク先はそれぞれ一意である（重複配線の回帰防止）", () => {
    render(<QuickLauncher />);
    const links = screen.getAllByRole("link");
    const hrefs = links.map((el) => el.getAttribute("href"));
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  it("気象、事例、危険予知の順に朝礼を進められる", () => {
    render(<QuickLauncher />);
    const tasks = screen.getByRole("list").querySelectorAll("a");
    expect(Array.from(tasks, (task) => task.getAttribute("href"))).toEqual([
      "/risk", "/accidents", "/ky",
    ]);
    expect(tasks[0].textContent).toContain("警報の発表時刻と日予報の取得時刻");
    expect(screen.getByRole("link", { name: "法令をAIに聞く" }).getAttribute("href")).toBe("/chatbot");
  });
});
