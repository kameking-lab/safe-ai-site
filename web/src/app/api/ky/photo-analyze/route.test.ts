// @vitest-environment node
import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import sharp from "sharp";
import { it, expect, vi, beforeEach, afterEach } from "vitest";
import { sampleHazards } from "@/lib/ky/photo-sample";
const m = vi.hoisted(() => ({
  generate: vi.fn(),
  member: vi.fn(),
  limited: false,
  usage: vi.fn(),
  budget: vi.fn(),
}));
vi.mock("@google/genai", async (orig) => ({
  ...(await orig<typeof import("@google/genai")>()),
  GoogleGenAI: class {
    models = { generateContent: m.generate };
  },
}));
vi.mock("@/lib/mobile/http", async (orig) => ({
  ...(await orig<typeof import("@/lib/mobile/http")>()),
  member: m.member,
}));
vi.mock("@/lib/mobile/usage", async (orig) => ({
  ...(await orig<typeof import("@/lib/mobile/usage")>()),
  withUsage: m.usage,
  withProviderBudget: m.budget,
}));
import { POST } from "./route";
async function request(patch: Record<string, unknown> = {}) {
  const image = (
    await sharp({
      create: { width: 16, height: 8, channels: 3, background: "#355" },
    })
      .jpeg()
      .toBuffer()
  ).toString("base64");
  return new Request("https://example.test/api/ky/photo-analyze", {
    method: "POST",
    body: JSON.stringify({ image, work: "荷運び", consent: true, ...patch }),
  });
}
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("GEMINI_API_KEY", "mock");
  vi.stubEnv("GEMINI_EXTERNAL_AI_ENABLED", "true");
  m.limited = false;
  m.usage.mockImplementation(async (_request, _feature, run) =>
    m.limited
      ? Response.json(
          { error: { code: "DAILY_LIMIT_REACHED" } },
          { status: 429 },
        )
      : run(),
  );
  m.member.mockResolvedValue("member");
  m.budget.mockImplementation(async (fn) => fn());
});
afterEach(() => vi.unstubAllEnvs());
it("allows same-origin guest photos only during the pause, with input checks", async () => {
  m.member.mockRejectedValue(new Error("UNAUTHORIZED"));
  const photo = await request({ consent: false });
  photo.headers.set("origin", "https://example.test");
  expect((await POST(photo)).status).toBe(PUBLIC_COMMERCE_PAUSED ? 428 : 401);
  expect(m.generate).not.toHaveBeenCalled();
});
it("never lets an app guest skip membership: the web pause does not apply to the app", async () => {
  m.member.mockRejectedValue(new Error("UNAUTHORIZED"));
  const photo = await request({ consent: false });
  photo.headers.set("x-anzen-native", "1");
  expect((await POST(photo)).status).toBe(401);
  expect(m.generate).not.toHaveBeenCalled();
});
it("requires membership before inspecting a photograph without a trusted origin", async () => {
  m.member.mockRejectedValue(new Error("UNAUTHORIZED"));
  expect((await POST(await request())).status).toBe(401);
  expect(m.generate).not.toHaveBeenCalled();
});
it.each([
  [{ consent: false }, 428],
  [{ work: "山田株式会社の現場" }, 422],
  [{ image: "invalid" }, 400],
  [{ work: "長".repeat(501) }, 400],
  [{ image: undefined, work: "　 ", weather: "晴れ" }, 400],
])("rejects unsafe input", async (patch, status) => {
  expect(
    (await POST(await request(patch as Record<string, unknown>))).status,
  ).toBe(status);
  expect(m.budget).not.toHaveBeenCalled();
});
it("blocks personal information in a description without an image or consent", async () => {
  const response = await POST(
    await request({
      image: undefined,
      consent: undefined,
      work: "連絡先は090-1234-5678です",
    }),
  );
  expect(response.status).toBe(422);
  expect((await response.json()).error.code).toBe("sensitive_data");
  expect(m.usage).not.toHaveBeenCalled();
  expect(m.generate).not.toHaveBeenCalled();
});
it.each([
  [
    "text only",
    { image: undefined, consent: undefined, work: "塗".repeat(500) },
    false,
  ],
  ["photo only", { work: undefined }, true],
  ["photo and description", { work: "特に墜落を防ぎたい" }, true],
] as const)(
  "analyzes %s as one ky_photo operation",
  async (_name, patch, hasPhoto) => {
    m.generate.mockResolvedValue({
      text: JSON.stringify({ work: "塗装", hazards: sampleHazards }),
    });
    expect((await POST(await request(patch))).status).toBe(200);
    expect(m.usage).toHaveBeenCalledTimes(1);
    expect(m.usage.mock.calls[0][1]).toBe("ky_photo");
    expect(m.budget.mock.calls[0][1].imageTokens).toBe(hasPhoto ? 1100 : undefined);
    const parts = m.generate.mock.calls[0][0].contents[0].parts;
    expect(parts).toHaveLength(hasPhoto ? 2 : 1);
    if (hasPhoto) expect(parts[1].inlineData.mimeType).toBe("image/jpeg");
    if (patch.work) expect(parts[0].text).toContain(patch.work);
  },
);
it("preserves quota refusal before the provider", async () => {
  m.limited = true;
  expect((await POST(await request())).status).toBe(429);
  expect(m.generate).not.toHaveBeenCalled();
});
it("fails closed when external AI is disabled", async () => {
  vi.stubEnv("GEMINI_EXTERNAL_AI_ENABLED", "false");
  expect((await POST(await request())).status).toBe(503);
  expect(m.generate).not.toHaveBeenCalled();
});
it("requires a priced image reservation and schema; sends no participants", async () => {
  m.generate.mockResolvedValue({
    text: JSON.stringify({
      work: "荷運び",
      hazards: sampleHazards,
      checks: ["足場の近くの電線との距離", sampleHazards[0].hazard],
    }),
    usageMetadata: { promptTokenCount: 195 },
  });
  const response = await POST(
    await request({ participants: [{ name: "participant-secret" }] }),
  );
  expect(response.status).toBe(200);
  // 候補と同じ文は「現場で確かめること」に重ねない。
  expect(await response.json()).toEqual({
    work: "荷運び",
    hazards: sampleHazards,
    checks: ["足場の近くの電線との距離"],
  });
  const payload = m.generate.mock.calls[0][0];
  expect(payload.contents[0].parts[1].inlineData.mimeType).toBe("image/jpeg");
  expect(payload.config.responseMimeType).toBe("application/json");
  expect(payload.config.responseSchema.required).toContain("hazards");
  expect(payload.config.responseSchema.properties.checks.maxItems).toBe("2");
  expect(JSON.stringify(payload)).not.toContain("participant-secret");
  expect(m.budget.mock.calls[0][1]).toMatchObject({
    imageTokens: 1100,
    maxOutputTokens: 2048,
  });
  expect(m.budget.mock.calls[0][3]).toEqual({ required: true });
});
it("returns no chargeable answer for broken JSON or too few candidates", async () => {
  for (const value of [
    "bad",
    JSON.stringify({ work: "運搬", hazards: [sampleHazards[0]] }),
  ]) {
    m.generate.mockResolvedValue({ text: value });
    expect((await POST(await request())).status).toBe(422);
  }
});
