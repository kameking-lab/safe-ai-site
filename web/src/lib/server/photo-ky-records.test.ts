// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";
import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import { eraseAllPhotoRecordsFor, purgeLapsedPhotoRecords } from "./photo-ky-records";

const fixture = vi.hoisted(() => ({
  end: new Date(0),
  before: vi.fn(),
  from: vi.fn(),
}));
vi.mock("@/lib/supabase/server", () => ({ getServiceSupabase: () => ({ from: fixture.from }) }));
vi.mock("@/lib/server/cloud-owner-key", () => ({ cloudOwnerFor: () => "owner" }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    mobileGrant: { groupBy: async () => [{ userId: "member", _max: { expiresAt: fixture.end } }] },
    subscription: { findMany: async () => [] },
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
  fixture.from.mockImplementation(() => ({
    count: 1,
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    lte: fixture.before,
    limit: async () => ({ data: [] }),
    delete: vi.fn().mockReturnThis(),
  }));
});

it("旧契約の期限で新たに保存した写真KYや登録地点を消さない", async () => {
  expect(await purgeLapsedPhotoRecords()).toBe(1);
  expect(fixture.before.mock.calls).toEqual(PUBLIC_COMMERCE_PAUSED
    ? Array(2).fill(["inserted_at", fixture.end.toISOString()]) : []);
  expect(fixture.from.mock.calls.flat().includes("ky_photo_areas")).toBe(!PUBLIC_COMMERCE_PAUSED);
});

it("退会時は保存日時にかかわらず登録地点も消す", async () => {
  await eraseAllPhotoRecordsFor("owner");
  expect(fixture.before).not.toHaveBeenCalled();
  expect(fixture.from).toHaveBeenCalledWith("ky_photo_areas");
});
