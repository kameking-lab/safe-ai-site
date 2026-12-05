// @vitest-environment node
import { expect, it, vi } from "vitest";

const entries = [
  {
    id: "2023-D-1",
    year: 2023,
    type: "墜落、転落",
    description: "屋根の上で作業中に墜落したもの。",
    detailPath: "/fatal-accidents/2023-D-1",
  },
  {
    id: "2022-D-2",
    year: 2022,
    type: "墜落、転落",
    description: "外壁の塗装のため足場の上を移動中に墜落したもの。",
    detailPath: "/fatal-accidents/2022-D-2",
  },
  {
    id: "2024-D-3",
    year: 2024,
    type: "墜落、転落",
    description: "足場の塗装中の墜落。個別ページなし。",
  },
  {
    id: "2021-D-4",
    year: 2021,
    type: "墜落、転落",
    description: "はしごで昇降中に墜落したもの。",
    detailPath: "/fatal-accidents/2021-D-4",
  },
];
vi.mock("@/lib/accident-news/serious-cases", () => ({
  filterSeriousCasesPage: vi.fn(({ type }: { type: string }) => ({
    cases: entries.filter((e) => e.type === type),
  })),
}));
import { GET } from "./route";

const get = (query: string) =>
  GET(new Request("https://example.test/api/ky/similar-case?" + query));

it("prefers a published case that shares a word with the work", async () => {
  const res = await get(
    "type=" +
      encodeURIComponent("墜落、転落") +
      "&kw=" +
      encodeURIComponent("足場,塗装"),
  );
  expect(res.status).toBe(200);
  expect((await res.json()).case).toEqual({
    id: "2022-D-2",
    title: "2022年　外壁の塗装のため足場の上を移動中に墜落したもの。",
  });
});

it("returns nothing when no work word matches, and rejects unknown types", async () => {
  const res = await get("type=" + encodeURIComponent("墜落、転落"));
  expect((await res.json()).case).toBeNull();
  const crane = await get(
    "type=" + encodeURIComponent("墜落、転落") + "&kw=" + encodeURIComponent("クレーン"),
  );
  expect((await crane.json()).case).toBeNull();
  expect((await get("type=" + encodeURIComponent("感電"))).status).toBe(200);
  expect(
    await (await get("type=" + encodeURIComponent("感電"))).json(),
  ).toEqual({ case: null });
  expect((await get("type=x")).status).toBe(400);
});

it("matches work words containing hiragana", async () => {
  const params = new URLSearchParams({ type: "墜落、転落", kw: "はしご" });
  const res = await get(params.toString());
  expect((await res.json()).case?.id).toBe("2021-D-4");
});
