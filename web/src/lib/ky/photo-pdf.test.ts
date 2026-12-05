import { expect, it, vi } from "vitest";
import { sampleHazards } from "./photo-sample";
import type { PhotoRecord } from "./photo-ky";

vi.mock("./photo-image", () => ({
  loadPhoto: vi.fn(async () => ({ width: 10, height: 10 })),
  placeText: (s: string) => s,
}));
import { photoPdfPages } from "./photo-pdf";

it("prints the leader, goal, marks and decision line of a reopened record", async () => {
  const texts: string[] = [];
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    () =>
      ({
        fillRect: vi.fn(),
        drawImage: vi.fn(),
        fillText: (s: string) => texts.push(s),
      }) as unknown as CanvasRenderingContext2D,
  );
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue(
    "data:image/jpeg;base64,page",
  );
  const record: PhotoRecord = {
    id: "r",
    areaId: "kanagawa-yokohama",
    areaLabel: "横浜市",
    workDate: "2026-12-05",
    weather: "晴れ",
    work: "足場の塗装",
    photo: "",
    items: [
      { ...sampleHazards[0], origin: "ai" },
      { ...sampleHazards[1], origin: "added" },
    ],
    participants: [{ name: "山田", kind: "sign", image: "data:x" }],
    createdAt: "2026-12-05T00:00:00.000Z",
    leader: "佐藤",
    goal: "手すりを付けよう ヨシ！",
  };
  expect(await photoPdfPages(record)).toEqual(["page"]);
  expect(texts).toContain("2026-12-05　晴れ　職長 佐藤");
  expect(texts).toContain("今日の行動目標　手すりを付けよう ヨシ！");
  expect(texts).toEqual(expect.arrayContaining(["AI", "追加"]));
  expect(texts).toContain(
    "候補はAI（Google Gemini）が作成し、佐藤 が確かめて決定",
  );
  texts.length = 0;
  await photoPdfPages({ ...record, leader: undefined, goal: undefined });
  expect(texts.some((t) => t.includes("確かめて決定"))).toBe(false);
});
