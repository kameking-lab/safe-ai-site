import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { WbgtCalculatorClient } from "./wbgt-calculator-client";

it("湿度が空欄・範囲外の間は推定値を消し、屋内へ切り替えると日射なしの式で再計算する", () => {
  render(<WbgtCalculatorClient />);
  const humidity = screen.getByLabelText("相対湿度 (%)");
  const status = screen.getByRole("status");
  for (const value of ["", "101"]) {
    fireEvent.change(humidity, { target: { value } });
    expect(status.textContent).toContain("範囲で入力");
    expect(status.textContent).not.toMatch(/\d+\.\d °C/);
  }
  fireEvent.change(humidity, { target: { value: "50" } });
  fireEvent.change(screen.getByLabelText("気温 (°C)"), { target: { value: "25" } });
  fireEvent.change(screen.getByLabelText("黒球温度 (°C)"), { target: { value: "35" } });
  expect(status.textContent).toContain("22.1 °C");
  expect(screen.getByText(/日射ありのWBGT/)).toBeTruthy();
  fireEvent.change(screen.getByLabelText("作業環境"), { target: { value: "indoor" } });
  expect(status.textContent).toContain("23.1 °C");
  expect(screen.getByText(/日射なしのWBGT/)).toBeTruthy();
});
