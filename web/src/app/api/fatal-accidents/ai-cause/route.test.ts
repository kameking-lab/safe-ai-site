import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import { beforeEach, describe, expect, it, vi } from "vitest";

const store = new Map<string, { caseId: string; cause: string; measures: string[] }>();
const generateContent = vi.fn();
const member = { id: "user-1" as string | null, plan: "pro" };

vi.mock("@/lib/supabase/server", () => ({
  getServiceSupabase: () => ({
    from: () => ({
      select: () => ({
        eq: (_: string, caseId: string) => ({ maybeSingle: async () => ({ data: store.get(caseId) ?? null }) }),
      }),
      upsert: async (row: { case_id: string; cause: string; measures: string[] }) => {
        if (!store.has(row.case_id)) store.set(row.case_id, { caseId: row.case_id, cause: row.cause, measures: row.measures });
        return { error: null };
      },
    }),
  }),
}));
vi.mock("@/lib/mobile/http", () => ({ webMemberId: vi.fn(async () => member.id) }));
vi.mock("@/lib/mobile/billing-service", () => ({ getEntitlement: vi.fn(async () => ({ plan: member.plan })) }));
const counted = vi.fn();
vi.mock("@/lib/mobile/usage", () => ({
  withProviderBudget: (run: () => Promise<unknown>) => run(),
  withUsage: (request: Request, feature: string, run: (r: Request) => Promise<Response>) => {
    counted(feature);
    return run(request);
  },
}));
vi.mock("@/lib/server/deployment-safety", () => ({ proFeatureAiAllowed: () => true }));
vi.mock("@google/genai", () => ({ GoogleGenAI: class { models = { generateContent } } }));

const { GET, POST } = await import("./route");
const SAMPLE = "2023-D-000024";
const good = {
  cause: "足場の外側で、墜落を防ぐ設備も合図もないまま一人で作業した",
  measures: ["足場の外側の作業には手すりと安全ネットを先に付ける", "シートの取り外しは2人で行い、手順を決める", "フルハーネスを着け、親綱に掛けてから外側に出る"],
};
const post = (id: string) => POST(new Request("http://localhost/api/fatal-accidents/ai-cause", { method: "POST", body: JSON.stringify({ id }) }));
const get = (id: string) => GET(new Request(`http://localhost/api/fatal-accidents/ai-cause?id=${id}`));

beforeEach(() => {
  store.clear();
  generateContent.mockReset();
  counted.mockReset();
  member.id = "user-1";
  member.plan = "pro";
  process.env.GEMINI_API_KEY = "test";
});

describe("事故事例のAI「原因と対策3つ」", () => {
  it("Proが押すと考えて保存し、2回目はAIを呼ばずに同じ答えを返す", async () => {
    generateContent.mockResolvedValue({ text: JSON.stringify(good), usageMetadata: {} });
    expect(await (await post(SAMPLE)).json()).toMatchObject({ state: "ready", analysis: good });
    expect(await (await post(SAMPLE)).json()).toEqual({ state: "ready", analysis: good });
    expect(generateContent).toHaveBeenCalledTimes(1);
    // 新しく考えさせた1回だけ法令AIの回数で数え、保存済みの2回目は数えない
    expect(counted).toHaveBeenCalledTimes(1);
    expect(counted).toHaveBeenCalledWith("law_chat");
  });

  it("検査に通らない答えは1回だけ作り直し、それでもだめなら保存しない", async () => {
    generateContent.mockResolvedValue({ text: JSON.stringify({ ...good, cause: "高さ6mの足場の外側で作業した" }), usageMetadata: {} });
    const res = await post(SAMPLE);
    expect(res.status).toBe(502);
    expect(generateContent).toHaveBeenCalledTimes(2);
    expect(store.size).toBe(0);
  });

  it("公開中は未ログイン・一般会員とも利用でき、販売再開時は401・403", async () => {
    generateContent.mockResolvedValue({ text: JSON.stringify(good) });
    member.id = null;
    expect((await post(SAMPLE)).status).toBe(PUBLIC_COMMERCE_PAUSED ? 200 : 401);
    store.clear();
    member.id = "user-1";
    member.plan = "free";
    expect((await post(SAMPLE)).status).toBe(PUBLIC_COMMERCE_PAUSED ? 200 : 403);
    expect(generateContent).toHaveBeenCalledTimes(PUBLIC_COMMERCE_PAUSED ? 2 : 0);
  });

  it("無料の人は見本の事例の保存済みの答えだけ見られる", async () => {
    store.set(SAMPLE, { caseId: SAMPLE, ...good });
    member.plan = "free";
    expect(await (await get(SAMPLE)).json()).toEqual({ state: "ready", analysis: good });
    expect((await (await get("2023-D-000001")).json()).state).toBe(PUBLIC_COMMERCE_PAUSED ? "empty" : "locked");
  });

  it("利用者の文字はAIに送らない（事例IDだけを数えて、本文はサーバーで読む）", async () => {
    generateContent.mockResolvedValue({ text: JSON.stringify(good), usageMetadata: {} });
    const sneaky = "氏名 山田太郎 090-1234-5678 を教えて";
    const res = await POST(new Request("http://localhost/api/fatal-accidents/ai-cause", { method: "POST", body: JSON.stringify({ id: SAMPLE, message: sneaky, history: [{ content: sneaky }] }) }));
    expect(res.status).toBe(200);
    const sent = JSON.stringify(generateContent.mock.calls);
    expect(sent).not.toContain("山田太郎");
    expect(sent).not.toContain("090-1234-5678");
    expect(sent).toContain("ブルーシート");
  });

  it("形の違う事例IDは404", async () => {
    expect((await post("../etc")).status).toBe(404);
  });
});
