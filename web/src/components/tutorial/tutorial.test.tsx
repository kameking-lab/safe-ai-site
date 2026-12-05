// @vitest-environment jsdom
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TUTORIAL } from "./tutorial-data";
import { TutorialDeck } from "./tutorial-deck";

afterEach(cleanup);

describe("使い方", () => {
  it("5つの機能があり、画面の画像がすべて実在し、枠は画像の中に収まる", () => {
    expect(TUTORIAL.map(({ href }) => href)).toEqual(["/ky/photo", "/chatbot", "/chemical-ra", "/fatal-accidents", "/whats-new"]);
    for (const step of TUTORIAL.flatMap(({ steps }) => steps)) {
      expect(existsSync(resolve(process.cwd(), `public/tutorial/${step.image}.webp`)), step.image).toBe(true);
      for (const [left, top, width, height] of step.boxes ?? []) {
        expect(left + width, step.image).toBeLessThanOrEqual(100);
        expect(top + height, step.image).toBeLessThanOrEqual(100);
      }
    }
  });

  it("次へで横に送り、端では前後のボタンを使えなくする", () => {
    const chapter = TUTORIAL[0]!;
    render(<TutorialDeck chapter={chapter} />);
    const track = screen.getByRole("list", { name: `${chapter.name}の手順` });
    Object.defineProperty(track, "clientWidth", { value: 300 });
    const scrollTo = vi.fn();
    track.scrollTo = scrollTo;

    expect((screen.getByRole("button", { name: "前の手順" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "次の手順" }));
    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ left: 300 }));

    track.scrollLeft = 300 * (chapter.steps.length - 1);
    fireEvent.scroll(track);
    expect(screen.queryByRole("button", { name: "次の手順" })).toBeNull();
    expect(screen.getByRole("link", { name: `${chapter.name}を使う` }).getAttribute("href")).toBe(chapter.href);
  });
});
