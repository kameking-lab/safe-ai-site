// @vitest-environment node
import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import sharp from "sharp";
import { beforeEach, expect, it, vi } from "vitest";
import { sampleHazards } from "@/lib/ky/photo-sample";
const m = vi.hoisted(() => ({
  member: vi.fn(),
  rights: vi.fn(),
  ended: vi.fn(),
  client: vi.fn(),
  owner: vi.fn(),
}));
vi.mock("@/lib/mobile/http", async (orig) => ({
  ...(await orig<typeof import("@/lib/mobile/http")>()),
  member: m.member,
}));
vi.mock("@/lib/mobile/billing-service", () => ({
  getEntitlement: m.rights,
  billingDb: () => ({ mobileGrant: { findFirst: m.ended } }),
}));
vi.mock("@/lib/supabase/server", () => ({ getServiceSupabase: m.client }));
vi.mock("@/lib/server/cloud-owner", () => ({ getCloudOwnerId: m.owner }));
import { DELETE, GET, POST } from "./route";
const id = "f77005d7-1132-498e-aa92-bcef40cd21ac";
const prefix = "user_owner/" + id + "/";
const row = {
  id,
  owner: "user_owner",
  photo_path: prefix + "site.jpg",
  pdf_pages: [prefix + "sheet-0.jpg"],
  participants: [
    { name: "見本", kind: "sign", path: prefix + "participant-0.jpg" },
  ],
  work_date: "2026-12-05",
};
function request(method: string, body?: unknown) {
  return new Request("https://example.test/api/ky/photo-records?id=" + id, {
    method,
    headers: { "x-cloud-consent": "ky-photo-v1" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
function fixture() {
  const q = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    neq: vi.fn().mockReturnThis(),
    gt: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    range: vi.fn().mockResolvedValue({ data: [row] }),
    insert: vi.fn().mockResolvedValue({ error: null }),
    update: vi.fn().mockReturnThis(),
    single: vi.fn().mockResolvedValue({ data: { id } }),
    maybeSingle: vi.fn().mockResolvedValue({ data: row }),
    delete: vi.fn().mockReturnThis(),
  };
  const storage = {
    upload: vi.fn().mockResolvedValue({ error: null }),
    createSignedUrls: vi.fn().mockResolvedValue({
      data: [{ signedUrl: "site-url" }, { signedUrl: "sign-url" }],
    }),
    remove: vi.fn().mockResolvedValue({ error: null }),
    download: vi.fn().mockResolvedValue({ data: new Blob(["fixture"]) }),
  };
  m.client.mockReturnValue({ from: () => q, storage: { from: () => storage } });
  return { q, storage };
}
beforeEach(() => {
  vi.resetAllMocks();
  m.member.mockResolvedValue("member");
  m.owner.mockResolvedValue("user_owner");
  m.rights.mockResolvedValue({ plan: "pro", syncState: "verified" });
});
it("requires Pro for saving, but lets the verified owner delete at any plan", async () => {
  m.rights.mockResolvedValue({ plan: "free", syncState: "verified" });
  m.client.mockReturnValue(null);
  expect((await POST(request("POST", {}))).status).toBe(PUBLIC_COMMERCE_PAUSED ? 503 : 403);
  expect(m.client.mock.calls.length).toBe(PUBLIC_COMMERCE_PAUSED ? 1 : 0);
  // 解約した人も、自分の記録（顔写真・サイン入り）はいつでも消せる
  m.client.mockReturnValue(null);
  expect((await DELETE(request("DELETE"))).status).toBe(503);
  m.member.mockRejectedValue(new Error("UNAUTHORIZED"));
  expect((await GET(request("GET"))).status).toBe(401);
  expect((await DELETE(request("DELETE"))).status).toBe(401);
});
it("reports unconfigured storage for a Pro device fallback", async () => {
  m.client.mockReturnValue(null);
  const res = await POST(request("POST", {}));
  expect(res.status).toBe(503);
  expect(await res.json()).toEqual({ reason: "cloud_not_configured" });
});
it("lists or signs only live ready records for this owner for five minutes", async () => {
  const { q, storage } = fixture();
  const list = await GET(
    new Request("https://example.test/api/ky/photo-records"),
  );
  expect(list.status).toBe(200);
  expect(q.eq).toHaveBeenCalledWith("owner", row.owner);
  expect(q.eq).toHaveBeenCalledWith("state", "ready");
  const res = await GET(request("GET"));
  expect(await res.json()).toMatchObject({
    record: { photo: "site-url", participants: [{ image: "sign-url" }] },
  });
  expect(storage.createSignedUrls).toHaveBeenCalledWith(
    [row.photo_path, row.participants[0].path],
    300,
  );
  q.maybeSingle.mockResolvedValue({
    data: { ...row, photo_path: "other-owner/site.jpg" },
  });
  expect((await GET(request("GET"))).status).toBe(502);
  expect(storage.createSignedUrls).toHaveBeenCalledTimes(1);
});
it("opens and deletes a record with both tap confirmations and optional signatures", async () => {
  const { q, storage } = fixture();
  q.maybeSingle.mockResolvedValue({
    data: { ...row, participants: [{ name: "確認済み", kind: "check", path: "" }, ...row.participants] },
  });
  const res = await GET(request("GET"));
  expect(await res.json()).toMatchObject({
    record: { participants: [
      { name: "確認済み", kind: "check", image: "" },
      { name: "見本", kind: "sign", image: "sign-url" },
    ] },
  });
  expect(storage.createSignedUrls).toHaveBeenCalledWith([row.photo_path, row.participants[0].path], 300);
  expect((await DELETE(request("DELETE"))).status).toBe(200);
  expect(storage.remove).toHaveBeenCalledWith([row.photo_path, ...row.pdf_pages, row.participants[0].path]);
});
it("returns a PDF alone during the 90-day export period and rejects expired access", async () => {
  const { storage } = fixture();
  m.rights.mockResolvedValue({ plan: "free", syncState: "verified" });
  m.ended.mockResolvedValue({ expiresAt: new Date() });
  const res = await GET(request("GET"));
  if (PUBLIC_COMMERCE_PAUSED) {
    expect(await res.json()).toMatchObject({ record: { photo: "site-url" } });
    expect(m.ended).not.toHaveBeenCalled();
    return;
  }
  expect(res.headers.get("content-type")).toBe("application/pdf");
  expect((await res.text()).startsWith("%PDF-")).toBe(true);
  expect(storage.createSignedUrls).not.toHaveBeenCalled();
  expect(storage.download).toHaveBeenCalledWith(row.pdf_pages[0]);
  const where = m.ended.mock.calls[0][0].where;
  expect(where.userId).toBe("member");
  expect(+where.expiresAt.lte - where.expiresAt.gt.getTime()).toBeCloseTo(
    90 * 86400000,
    -2,
  );
  m.ended.mockResolvedValue(null);
  expect((await GET(request("GET"))).status).toBe(403);
});
it("removes private images and print sheets before deleting the owned row", async () => {
  const { q, storage } = fixture();
  expect((await DELETE(request("DELETE"))).status).toBe(200);
  expect(storage.remove).toHaveBeenCalledWith([
    row.photo_path,
    ...row.pdf_pages,
    row.participants[0].path,
  ]);
  expect(q.delete).toHaveBeenCalledTimes(1);
  expect(q.eq).toHaveBeenCalledWith("owner", row.owner);
});
it("saves only verified images and rolls back an interrupted upload", async () => {
  const { q, storage } = fixture();
  const image = (
    await sharp({
      create: { width: 12, height: 12, channels: 3, background: "white" },
    })
      .jpeg()
      .toBuffer()
  ).toString("base64");
  const data = "data:image/jpeg;base64," + image;
  const body = {
    id,
    areaId: "tokyo-shinjuku",
    areaLabel: "private raw address",
    workDate: "2026-12-05",
    weather: "未確認",
    work: "運搬",
    photo: data,
    items: sampleHazards.slice(0, 3),
    participants: [{ name: "見本", kind: "sign", image: data }],
    pages: [image],
    leader: " 山田 ",
    goal: "手すりを付けよう ヨシ！",
    skipped: [{ hazard: "開口部から墜落する", measure: "蓋をする" }],
  };
  expect((await POST(request("POST", body))).status).toBe(201);
  expect(storage.upload).toHaveBeenCalledTimes(3);
  const inserted = q.insert.mock.calls[0][0];
  expect(inserted.area_label).not.toBe(body.areaLabel);
  expect(inserted).toMatchObject({
    leader: "山田",
    goal: "手すりを付けよう ヨシ！",
    skipped: body.skipped,
  });
  // Reopened from the history, the record keeps its leader, goal and skipped candidates.
  q.maybeSingle.mockResolvedValueOnce({ data: { ...row, ...inserted } });
  expect(await (await GET(request("GET"))).json()).toMatchObject({
    record: {
      leader: "山田",
      goal: "手すりを付けよう ヨシ！",
      skipped: body.skipped,
    },
  });
  for (const patch of [
    { leader: "長".repeat(41) },
    { goal: 1 },
    { skipped: [{ hazard: "", measure: "蓋をする" }] },
    { skipped: "開口部" },
  ])
    expect((await POST(request("POST", { ...body, ...patch }))).status).toBe(
      400,
    );
  expect(q.insert).toHaveBeenCalledTimes(1);
  expect(JSON.stringify(inserted)).not.toContain("base64");
  storage.upload.mockClear();
  expect((await POST(request("POST", { ...body, photo: "" }))).status).toBe(
    201,
  );
  expect(storage.upload.mock.calls.map(([path]) => path)).toEqual([
    row.pdf_pages[0],
    row.participants[0].path,
  ]);
  const textRow = q.insert.mock.calls[1][0];
  expect((await (await GET(request("GET"))).json()).record).not.toHaveProperty(
    "leader",
  );
  expect(textRow.photo_path).toBe("");
  q.maybeSingle.mockResolvedValue({ data: textRow });
  storage.createSignedUrls.mockResolvedValue({
    data: [{ signedUrl: "sign-url" }],
  });
  expect(await (await GET(request("GET"))).json()).toMatchObject({
    record: { photo: "", participants: [{ image: "sign-url" }] },
  });
  expect(storage.createSignedUrls).toHaveBeenCalledWith(
    [row.participants[0].path],
    300,
  );
  expect((await DELETE(request("DELETE"))).status).toBe(200);
  expect(storage.remove).toHaveBeenCalledWith([
    row.pdf_pages[0],
    row.participants[0].path,
  ]);
  // One or two chosen pairs are a record too; who wrote each pair is kept.
  const one = [{ ...sampleHazards[0], origin: "added" }];
  expect((await POST(request("POST", { ...body, items: one }))).status).toBe(
    201,
  );
  expect(q.insert.mock.calls[2][0].items).toEqual(one);
  for (const items of [[], sampleHazards.slice(0, 4)])
    expect((await POST(request("POST", { ...body, items }))).status).toBe(400);
  storage.remove.mockClear();
  storage.upload.mockResolvedValueOnce({ error: "offline" });
  expect((await POST(request("POST", body))).status).toBe(502);
  expect(storage.remove).toHaveBeenCalledTimes(1);
});

it("keeps blank scores of a rewritten pair as 未記入", async () => {
  const { q } = fixture();
  const image = (
    await sharp({
      create: { width: 12, height: 12, channels: 3, background: "white" },
    })
      .jpeg()
      .toBuffer()
  ).toString("base64");
  const data = "data:image/jpeg;base64," + image;
  const blankPair = {
    hazard: "荷を落とす",
    measure: "",
    likelihood: null,
    severity: null,
    residualLikelihood: null,
    residualSeverity: null,
    origin: "added",
  };
  const res = await POST(
    request("POST", {
      id,
      areaId: "tokyo-shinjuku",
      workDate: "2026-12-05",
      weather: "未確認",
      work: "運搬",
      photo: "",
      items: [blankPair],
      participants: [{ name: "見本", kind: "sign", image: data }],
      pages: [image],
    }),
  );
  expect(res.status).toBe(201);
  expect(q.insert.mock.calls[0][0]).toMatchObject({
    items: [blankPair],
    skipped: [],
  });
});
it("lists record ids of a period for Pro, oldest work day first", async () => {
  const { q } = fixture();
  const lte = vi.fn().mockReturnThis();
  const gte = vi.fn().mockReturnThis();
  const limit = vi.fn().mockResolvedValue({ data: [{ id }] });
  Object.assign(q, { gte, lte, limit });
  const get = (query: string) =>
    GET(new Request("https://example.test/api/ky/photo-records?" + query));
  const res = await get("from=2026-12-01&to=2026-12-31");
  expect(await res.json()).toEqual({ ids: [id] });
  expect(gte).toHaveBeenCalledWith("work_date", "2026-12-01");
  expect(lte).toHaveBeenCalledWith("work_date", "2026-12-31");
  expect(q.eq).toHaveBeenCalledWith("owner", "user_owner");
  expect(limit).toHaveBeenCalledWith(200);
  for (const bad of ["from=2026-12-31&to=2026-12-01", "from=x&to=2026-12-01", "to=2026-12-01"])
    expect((await get(bad)).status).toBe(400);
  m.rights.mockResolvedValue({ plan: "free", syncState: "verified" });
  m.ended.mockResolvedValue({ id: "grant" });
  expect((await get("from=2026-12-01&to=2026-12-31")).status).toBe(PUBLIC_COMMERCE_PAUSED ? 200 : 403);
});
