import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { WbgtCalculatorClient } from "./wbgt-calculator-client";

it("日射の有無で式を切り替え、黒球温度を消したら推定を止める", () => {
  render(<WbgtCalculatorClient />);
  const status = screen.getByRole("status");
  const globe = screen.getByLabelText("黒球温度 (°C)");
  expect(status.textContent).toContain("未測定の場合は計算できません");
  fireEvent.change(screen.getByLabelText("相対湿度 (%)"), { target: { value: "50" } });
  fireEvent.change(screen.getByLabelText("気温 (°C)"), { target: { value: "25" } });
  fireEvent.change(globe, { target: { value: "35" } });
  expect(status.textContent).toContain("22.1 °C");
  expect(screen.getByText(/日射ありのWBGT/)).toBeTruthy();
  expect(screen.getByRole("option", { name: /屋外の日陰/ })).toBeTruthy();
  fireEvent.change(screen.getByLabelText("日射の有無"), { target: { value: "shade" } });
  expect(status.textContent).toContain("23.1 °C");
  expect(screen.getByText(/日射なしのWBGT/)).toBeTruthy();
  fireEvent.change(globe, { target: { value: "" } });
  expect(status.textContent).not.toMatch(/\d+\.\d °C/);
  expect(screen.queryByText("使用した黒球温度")).toBeNull();
});

it.each([
  ["相対湿度 (%)", ["", "4", "100", "101"], "99"],
  ["気温 (°C)", ["", "-10", "9", "51", "55"], "50"],
] as const)("%sが空欄か範囲外なら推定値を消す", (label, invalid, valid) => {
  render(<WbgtCalculatorClient />);
  fireEvent.change(screen.getByLabelText("黒球温度 (°C)"), { target: { value: "35" } });
  const field = screen.getByLabelText(label);
  const status = screen.getByRole("status");
  for (const value of invalid) {
    fireEvent.change(field, { target: { value } });
    expect(status.textContent).toContain("範囲で入力");
    expect(status.textContent).not.toMatch(/\d+\.\d °C/);
  }
  fireEvent.change(field, { target: { value: valid } });
  expect(status.textContent).toMatch(/\d+\.\d °C/);
});
