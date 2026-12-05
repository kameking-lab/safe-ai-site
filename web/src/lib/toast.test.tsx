// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProgressRing } from "@/components/progress-ring";
import { toast } from "./toast";

describe("toast", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.runAllTimers();
    vi.useRealTimers();
    document.querySelector(".ui-toaster")?.remove();
  });

  it("最後の1件だけを読み上げ領域に出し、時間が来たら消す", () => {
    toast("1件目");
    toast("端末に保存しました");

    const hosts = document.querySelectorAll(".ui-toaster");
    expect(hosts).toHaveLength(1);
    expect(hosts[0]?.getAttribute("role")).toBe("status");
    expect(hosts[0]?.textContent).toBe("端末に保存しました");
    expect(hosts[0]?.querySelector(".ui-check")).not.toBeNull();

    vi.advanceTimersByTime(2400);
    expect(document.querySelector(".ui-toast")?.hasAttribute("data-leaving")).toBe(true);
    vi.advanceTimersByTime(200);
    expect(document.querySelector(".ui-toast")).toBeNull();
  });

  it("文字列はHTMLとして解釈せず、失敗の通知にはチェックを付けない", () => {
    toast("<b>保存できません</b>", "error");
    const item = document.querySelector(".ui-toast");
    expect(item?.textContent).toBe("<b>保存できません</b>");
    expect(item?.querySelector("b")).toBeNull();
    expect(item?.querySelector(".ui-check")).toBeNull();
  });
});

describe("ProgressRing", () => {
  afterEach(cleanup);

  it("途中は数、終わりはチェックを出し、範囲外の値を丸める", () => {
    const { rerender } = render(<ProgressRing value={2} max={5} label="入力" />);
    const ring = screen.getByRole("progressbar", { name: "入力" });
    expect(ring.getAttribute("aria-valuenow")).toBe("2");
    expect(ring.textContent).toBe("2/5");

    rerender(<ProgressRing value={9} max={5} label="入力" />);
    expect(ring.getAttribute("aria-valuenow")).toBe("5");
    expect(ring.querySelector(".ui-check")).not.toBeNull();
  });
});
