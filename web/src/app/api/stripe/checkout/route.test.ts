// @vitest-environment node
import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import { afterEach, expect, it, vi } from "vitest";
import { POST } from "./route";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: null }));

afterEach(() => vi.unstubAllEnvs());

it.each(["false", "true"])("販売停止は共通の購入管理の設定（%s）に優先する", async (ledger) => {
  vi.stubEnv("MOBILE_LEDGER_ENABLED", ledger);
  const response = await POST(new Request("https://example.test/api/stripe/checkout", {
    method: "POST",
    body: JSON.stringify({ plan: "pro" }),
  }));
  // 再開時は従来の設定チェックへ進む（このテストではDB未設定）。
  expect(response.status).toBe(PUBLIC_COMMERCE_PAUSED ? 404 : 503);
  const body = await response.json() as { error?: unknown };
  expect(JSON.stringify(body.error ?? "")).not.toContain("共通の購入管理");
});
