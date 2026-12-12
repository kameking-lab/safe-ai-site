import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Page from "./page";
describe("研修の参考試算", () => {
  it("様式の100円未満切り捨てを参考額と差額の両方に反映する", () => {
    render(<Page />);
    fireEvent.change(screen.getByLabelText(/対象経費・1人分/), { target: { value: "399999" } });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "1人分の参考額を計算する" }));
    expect(screen.getByText("経費助成 299,900円")).toBeDefined();
    expect(screen.getByText(/参考差額 100,099円/)).toBeDefined();
    expect(screen.getByText(/100円未満を切り捨てます/)).toBeDefined();
    expect(screen.getByRole("link", { name: /様式第6-2号/ }).getAttribute("href"))
      .toContain("mhlw.go.jp/content/11800000/001686402.pdf");
  });

  it("確認前は計算できず、計算後に条件を変えると古い結果を消す", () => {
    render(<Page />);
    const calculate = screen.getByRole("button", { name: "1人分の参考額を計算する" });
    expect((calculate as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(calculate);
    expect(screen.getByText("経費助成 75,000円")).toBeDefined();
    expect(screen.queryByText(/申請対象の助成金が見つかりました/)).toBeNull();
    fireEvent.change(screen.getByLabelText("訓練方法"), { target: { value: "elearning" } });
    expect(screen.queryByText("経費助成 75,000円")).toBeNull();
    fireEvent.change(screen.getByLabelText(/対象経費・1人分/), { target: { value: "1000000" } });
    fireEvent.click(calculate);
    expect(screen.getByText("経費助成 150,000円")).toBeDefined();
    fireEvent.change(screen.getByLabelText("訓練方法"), { target: { value: "other" } });
    expect(screen.queryByText("経費助成 150,000円")).toBeNull();
    expect((calculate as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/専門実践教育訓練の指定講座は/)).toBeDefined();
  });
});
