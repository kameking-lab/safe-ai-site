import { beforeEach, describe, expect, it, vi } from "vitest";

const generateContent = vi.fn();
const usage = vi.fn();
vi.mock("@/lib/mobile/usage", () => ({
  withUsage: (request: Request, feature: string, run: (r: Request) => Promise<Response>) => {
    usage(feature);
    return run(request);
  },
  withProviderBudget: (run: () => Promise<unknown>) => run(),
}));
vi.mock("@/lib/server/deployment-safety", () => ({ externalGenerativeAiAllowed: () => true }));
vi.mock("@google/genai", () => ({ GoogleGenAI: class { models = { generateContent } } }));

const { POST } = await import("./route");
const post = (body: unknown) => POST(new Request("http://localhost/api/voice/correct", { method: "POST", body: JSON.stringify(body) }));

beforeEach(() => {
  generateContent.mockReset();
  usage.mockReset();
  process.env.GEMINI_API_KEY = "test";
});

describe("音声入力のAI補正", () => {
  it("voice_fix の回数で数え、整えた文を返す", async () => {
    generateContent.mockResolvedValue({ text: "足場の手すりの高さは？", usageMetadata: {} });
    const res = await post({ text: "あしばのてすりのたかさは", consent: true });
    expect(await res.json()).toEqual({ text: "足場の手すりの高さは？" });
    expect(usage).toHaveBeenCalledWith("voice_fix");
  });

  it("同意なし・空・長すぎる入力はAIに送らない", async () => {
    expect((await post({ text: "足場", consent: false })).status).toBeGreaterThanOrEqual(400);
    expect((await post({ text: "", consent: true })).status).toBe(400);
    expect((await post({ text: "あ".repeat(501), consent: true })).status).toBe(400);
    expect(generateContent).not.toHaveBeenCalled();
  });

  it("足しすぎた答えは使わず、空で返す（数えない）", async () => {
    generateContent.mockResolvedValue({ text: "足場の手すりは高さ85cm以上が必要で、中さんも設けなければなりません。", usageMetadata: {} });
    expect(await (await post({ text: "足場の手すり", consent: true })).json()).toEqual({ text: "", original: "足場の手すり" });
  });
});
