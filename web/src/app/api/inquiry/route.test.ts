
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { __resetAutomationConsultIdempotencyForTests } from "@/lib/automation-consult/idempotency";
import { __resetAutomationConsultRateLimitForTests } from "@/lib/automation-consult/rate-limit";
import { INQUIRY_MAX_BODY_BYTES } from "@/lib/inquiry/schema";
import { POST } from "./route";

const sendEmailSafeMock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/external/resend-safe", () => ({ sendEmailSafe: sendEmailSafeMock }));

const body = {
  name: "研修 担当",
  email: "visitor@example.invalid",
  category: "training",
  theme: "KY・朝礼",
  message: "自社作業を題材にした講習を希望します。",
  website: "",
};
let sequence = 0;
function key() {
  return Date.now().toString(36) + ".inquiry-request-" + String(++sequence).padStart(5, "0");
}
function request(input: unknown = body, requestKey: string | null = key(), additionalHeaders?: HeadersInit) {
  const headers = new Headers({
    origin: "http://localhost",
    "content-type": "application/json",
    "x-forwarded-for": "192.0.2.30",
  });
  if (requestKey) headers.set("idempotency-key", requestKey);
  new Headers(additionalHeaders).forEach((value, name) => headers.set(name, value));
  return new Request("http://localhost/api/inquiry", {
    method: "POST", headers, body: JSON.stringify(input),
  });
}

beforeEach(() => {
  vi.stubEnv("AUTOMATION_CONSULT_STATE_BACKEND", "");
  vi.stubEnv("INQUIRY_INBOX", "owner@example.invalid");
  vi.stubEnv("INQUIRY_AUTOREPLY_ENABLED", "");
  vi.stubEnv("NOTIFY_FROM", "安全AIポータル <noreply@example.invalid>");
  vi.stubEnv("RESEND_API_KEY", "test-key");
  vi.stubEnv("SAFE_AI_STAGING_MODE", "");
  vi.stubEnv("VERCEL_ENV", "");
  __resetAutomationConsultIdempotencyForTests();
  __resetAutomationConsultRateLimitForTests();
  sendEmailSafeMock.mockReset().mockResolvedValue({ delivered: true, id: "mail" });
});
afterEach(() => vi.unstubAllEnvs());

describe("POST /api/inquiry", () => {
  it("rejects requests from another origin or without a valid key", async () => {
    expect((await POST(request(body, key(), { origin: "https://example.invalid" }))).status).toBe(403);
    expect((await POST(request(body, null))).status).toBe(400);
    expect(sendEmailSafeMock).not.toHaveBeenCalled();
  });

  it("rejects honeypot values, missing basics and oversized content", async () => {
    expect((await POST(request({ ...body, website: "bot" }))).status).toBe(400);
    for (const field of ["name", "email", "category", "message"]) {
      expect((await POST(request({ ...body, [field]: "" }))).status).toBe(400);
    }
    expect((await POST(request({ ...body, message: "長".repeat(4001) }))).status).toBe(400);
    expect((await POST(request(body, key(), {
      "content-length": String(INQUIRY_MAX_BODY_BYTES + 1),
    }))).status).toBe(413);
    expect(sendEmailSafeMock).not.toHaveBeenCalled();
  });

  it.each(["INQUIRY_INBOX", "RESEND_API_KEY"])("fails honestly when %s is missing", async (name) => {
    vi.stubEnv(name, "");
    const response = await POST(request());
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ ok: false, error: { code: "delivery_not_configured" } });
    expect(sendEmailSafeMock).not.toHaveBeenCalled();
  });

  it.each(["", "true"])("notifies only the owner with a test sender (autoreply=%s)", async (flag) => {
    vi.stubEnv("NOTIFY_FROM", "");
    vi.stubEnv("INQUIRY_AUTOREPLY_ENABLED", flag);
    const response = await POST(request());
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ ok: true, confirmationSent: false });
    expect(sendEmailSafeMock).toHaveBeenCalledTimes(1);
    expect(sendEmailSafeMock).toHaveBeenCalledWith(expect.objectContaining({
      from: "onboarding@resend.dev", to: "owner@example.invalid", replyTo: body.email,
    }));
  });

  it("keeps outbound sending blocked in preview", async () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    expect((await POST(request())).status).toBe(503);
    expect(sendEmailSafeMock).not.toHaveBeenCalled();
  });

  it("sends an owner notification and an acknowledgement only once for the same submission", async () => {
    vi.stubEnv("INQUIRY_AUTOREPLY_ENABLED", "true");
    const requestKey = key();
    const first = await POST(request(body, requestKey));
    const data = await first.json();
    expect(first.status).toBe(200);
    expect(data).toMatchObject({ ok: true, referenceId: expect.stringMatching(/^INQ-\d{8}-[0-9A-F]{12}$/), confirmationSent: true });
    expect(await (await POST(request(body, requestKey))).json()).toEqual(data);
    expect(sendEmailSafeMock).toHaveBeenCalledTimes(2);
    expect(sendEmailSafeMock).toHaveBeenNthCalledWith(1, expect.objectContaining({
      to: "owner@example.invalid",
      replyTo: body.email,
      text: expect.stringContaining(body.theme),
      idempotencyKey: "inquiry." + requestKey,
    }));
    expect(sendEmailSafeMock).toHaveBeenNthCalledWith(2, expect.objectContaining({
      to: body.email,
      text: expect.stringContaining(data.referenceId),
      idempotencyKey: "inquiry.confirmation." + requestKey,
    }));
    expect(sendEmailSafeMock.mock.calls[1][0].text).not.toContain(body.message);
    expect((await POST(request({ ...body, message: "異なる内容です。" }, requestKey))).status).toBe(409);
  });

  it("returns a failure without a receipt if the owner's mail fails and allows the same key to retry", async () => {
    sendEmailSafeMock.mockResolvedValueOnce({ delivered: false, reason: "send_failed" });
    const requestKey = key();
    const failed = await POST(request(body, requestKey));
    expect(failed.status).toBe(503);
    expect(await failed.json()).toMatchObject({ ok: false });
    expect(sendEmailSafeMock).toHaveBeenCalledTimes(1);
    expect((await POST(request(body, requestKey))).status).toBe(200);
    expect(sendEmailSafeMock).toHaveBeenCalledTimes(2);
  });

  it("keeps a real receipt when only the acknowledgement fails", async () => {
    vi.stubEnv("INQUIRY_AUTOREPLY_ENABLED", "true");
    sendEmailSafeMock.mockResolvedValueOnce({ delivered: true }).mockResolvedValueOnce({ delivered: false });
    const requestKey = key();
    const first = await POST(request(body, requestKey));
    expect(first.status).toBe(200);
    const result = await first.json();
    expect(result).toMatchObject({ ok: true, confirmationSent: false });
    expect(await (await POST(request(body, requestKey))).json()).toEqual(result);
    expect(sendEmailSafeMock).toHaveBeenCalledTimes(2);
  });

  it("allows at most five submissions per ten-minute window for the same client", async () => {
    for (let i = 0; i < 5; i++) expect((await POST(request())).status).toBe(200);
    const limited = await POST(request());
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get("retry-after"))).toBeGreaterThan(0);
    expect(sendEmailSafeMock).toHaveBeenCalledTimes(5);
  });
});
