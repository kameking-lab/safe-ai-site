import { describe, expect, it, vi } from "vitest";
import { fetchLaborTrendItems } from "@/lib/signage/parse-labor-rss";
import { loadHomeLatestAccidentNews } from "./home-accident-server";

vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));
vi.mock("@/lib/signage/parse-labor-rss", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/signage/parse-labor-rss")>(),
  fetchLaborTrendItems: vi.fn(),
}));

describe("事故速報の掲載状態", () => {
  it("見出しを取得できないときは集計の代替表示を約束しない", async () => {
    vi.mocked(fetchLaborTrendItems).mockResolvedValueOnce([]).mockRejectedValueOnce(new Error());
    for (const news of [await loadHomeLatestAccidentNews(), await loadHomeLatestAccidentNews()]) {
      expect(news).toMatchObject({
        status: "unavailable", items: [], emptyReason: "no-headlines",
        message: "報道RSSから見出しを取得できませんでした。事故の有無は判断できません。",
      });
    }
  });

  it("見出しを取得できても掲載対象外なら、取得失敗と区別する", async () => {
    vi.mocked(fetchLaborTrendItems).mockResolvedValueOnce([{
      title: "対象外のテスト見出し", link: "https://example.invalid/", pubDate: new Date().toUTCString(),
    }]);
    expect(await loadHomeLatestAccidentNews()).toMatchObject({
      status: "unavailable", items: [], emptyReason: "no-match",
      message: "取得した見出しに掲載条件に合う記事がありませんでした。事故の有無は判断できません。",
    });
  });
});
