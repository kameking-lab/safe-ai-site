// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const billing = vi.hoisted(() => ({
  reserve: vi.fn(async () => ({ id: "legacy-intent", status: "pending" })),
  prepare: vi.fn(async () => ({ id: "prepared-intent" })),
}));
vi.mock("@/lib/mobile/billing-service", () => ({
  APPLE_PREPARATION_TIMEOUT_MS: 2500,
  reservePurchase: billing.reserve,
  prepareApplePurchase: billing.prepare,
}));
vi.mock("@/auth", () => ({ auth: async () => ({ user: { id: "member" } }) }));
import { POST } from "./route";

const url = "http://localhost/api/billing/purchase-intents";
const validBody = { appUserId: "mock-app-user-identity", attemptId: "8facdab9-92c2-4a98-8558-ea517dd7bb6d" };
const post = (body?: string) => new Request(url, { method: "POST", headers: { Origin: new URL(url).origin }, body });

beforeEach(() => vi.clearAllMocks());
afterEach(() => vi.useRealTimers());

it.each([undefined, "{}"])("keeps legacy reservation requests compatible (body=%s)", async (body) => {
  const response = await POST(post(body));
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ id: "legacy-intent", status: "pending" });
  expect(billing.reserve).toHaveBeenCalledExactlyOnceWith("member");
  expect(billing.prepare).not.toHaveBeenCalled();
});

it("prepares a new Apple attempt once without a second reservation", async () => {
  vi.useFakeTimers();
  const now = Date.now();
  const request = post(JSON.stringify(validBody));
  const response = await POST(request);
  expect(response.status).toBe(200);
  expect(billing.prepare).toHaveBeenCalledExactlyOnceWith("member", validBody.appUserId, validBody.attemptId, {
    deadline: now + 2500,
    signal: request.signal,
  });
  expect(billing.reserve).not.toHaveBeenCalled();
  expect(vi.getTimerCount()).toBe(0);
});

it.each([JSON.stringify({ attemptId: validBody.attemptId }), "{"])("rejects invalid preparation before reserving or reconciling (%s)", async (body) => {
  const response = await POST(post(body));
  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ error: { code: "INVALID_REQUEST" } });
  expect(billing.prepare).not.toHaveBeenCalled();
  expect(billing.reserve).not.toHaveBeenCalled();
});

it("returns the mobile timeout response even if reconciliation has yet to settle", async () => {
  vi.useFakeTimers();
  const delayed = Promise.withResolvers<{ id: string }>();
  billing.prepare.mockReturnValueOnce(delayed.promise);
  const pending = POST(post(JSON.stringify(validBody)));
  await vi.advanceTimersByTimeAsync(2500);
  const response = await pending;
  expect(response.status).toBe(408);
  expect(await response.json()).toEqual({ error: { code: "PURCHASE_PREPARATION_EXPIRED" } });
  delayed.resolve({ id: "arrived-late" });
});
