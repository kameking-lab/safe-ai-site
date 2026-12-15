import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import { getServiceSupabase } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { cloudOwnerFor } from "@/lib/server/cloud-owner-key";
import type { SupabaseClient } from "@supabase/supabase-js";

export const table = "ky_photo_records";
export const bucket = "ky-photo";
type AssetRow = {
  id: string;
  owner: string;
  photo_path: string;
  pdf_pages: string[];
  participants: { path: string; kind?: string }[];
};

export async function erasePhotoRecord(db: SupabaseClient, row: AssetRow) {
  const marked = await db
    .from(table)
    .update({ state: "deleting" })
    .eq("owner", row.owner)
    .eq("id", row.id);
  if (marked.error) throw new Error("storage_unavailable");
  const paths = [
    ...(row.photo_path ? [row.photo_path] : []),
    ...row.pdf_pages,
    ...row.participants.flatMap((p) => p.kind === "check" && p.path === "" ? [] : [p.path]),
  ];
  if (!paths.every((path) => path.startsWith(row.owner + "/" + row.id + "/")))
    throw new Error("invalid_path");
  const removed = await db.storage.from(bucket).remove(paths);
  if (removed.error) throw new Error("storage_unavailable");
  const result = await db
    .from(table)
    .delete()
    .eq("owner", row.owner)
    .eq("id", row.id);
  if (result.error) throw new Error("storage_unavailable");
}
export async function purgePhotoRecords() {
  const db = getServiceSupabase();
  if (!db) return 0;
  const now = new Date();
  const expired = `expires_at.lte.${now.toISOString()},state.eq.deleting,and(state.eq.pending,inserted_at.lt.${new Date(+now - 3600000).toISOString()})`;
  let deleted = 0;
  const failedIds = new Set<string>();
  for (;;) {
    const { data, error } = await db
      .from(table)
      .select("id,owner,photo_path,pdf_pages,participants")
      .or(expired)
      .order("expires_at", { ascending: true })
      .limit(8 + failedIds.size);
    if (error) throw new Error("storage_unavailable");
    // 1件の失敗で残りが止まらないよう、失敗した行は飛ばして次へ進む（翌日にもう一度試す）。
    const rows = data.filter((row) => !failedIds.has(row.id)).slice(0, 8);
    const results = await Promise.allSettled(rows.map((row) => erasePhotoRecord(db, row)));
    results.forEach((result, index) => {
      if (result.status === "fulfilled") deleted += 1;
      else failedIds.add(rows[index]!.id);
    });
    if (rows.length < 8 || results.every((result) => result.status === "rejected")) return deleted;
  }
}

/** 退会したとき、その人の写真KYの記録（表・写真・サイン・PDF）と登録地点をすべて消す。 */
export async function eraseAllPhotoRecordsFor(owner: string) {
  const db = getServiceSupabase();
  if (!db) return;
  await eraseOwnerRecords(db, owner);
}

async function eraseOwnerRecords(db: SupabaseClient, owner: string, insertedThrough?: string) {
  for (let round = 0; round < 1000; round++) {
    const query = db.from(table).select("id,owner,photo_path,pdf_pages,participants").eq("owner", owner);
    if (insertedThrough) query.lte("inserted_at", insertedThrough);
    const { data, error } = await query.limit(20);
    if (error) throw new Error("storage_unavailable");
    if (!data.length) break;
    await Promise.all(data.map((row) => erasePhotoRecord(db, row)));
  }
  if (insertedThrough) return; // 登録地点は引き続き使用する。
  const areas = await db.from("ky_photo_areas").delete().eq("owner", owner);
  if (areas.error) throw new Error("storage_unavailable");
}

const LAPSE_MS = 90 * 86400000;

/** Pro の支払い期間が最後に終わってから90日を過ぎた人の、クラウドの写真KYの記録を消す（プライバシーポリシーのとおり）。 */
export async function purgeLapsedPhotoRecords(now = new Date()) {
  const db = getServiceSupabase();
  if (!db || !prisma) return 0;
  const cutoff = new Date(now.getTime() - LAPSE_MS);
  const [grants, subscriptions] = await Promise.all([
    prisma.mobileGrant.groupBy({ by: ["userId"], where: { environment: "PRODUCTION" }, _max: { expiresAt: true } }),
    prisma.subscription.findMany({ where: { stripeSubscriptionId: { not: null } }, select: { userId: true, currentPeriodEnd: true, status: true } }),
  ]);
  const lastPaid = new Map<string, number>();
  const keep = (userId: string, end: Date | null | undefined) => {
    const t = end ? end.getTime() : now.getTime(); // 終わりが分からないものは消さない
    lastPaid.set(userId, Math.max(lastPaid.get(userId) ?? 0, t));
  };
  for (const g of grants) keep(g.userId, g._max.expiresAt);
  for (const s of subscriptions) keep(s.userId, s.status === "active" ? now : s.currentPeriodEnd);
  let erased = 0;
  for (const [userId, end] of lastPaid) {
    if (end > cutoff.getTime()) continue;
    const owner = cloudOwnerFor(userId);
    // 新たに保存できる記録は過去の解約で消さない。端末の作業日ではなくサーバーの保存日時を使う。
    const insertedThrough = PUBLIC_COMMERCE_PAUSED ? new Date(end).toISOString() : undefined;
    const query = db.from(table).select("id", { count: "exact", head: true }).eq("owner", owner);
    if (insertedThrough) query.lte("inserted_at", insertedThrough);
    const { count } = await query;
    if (!count) continue;
    try {
      await eraseOwnerRecords(db, owner, insertedThrough);
      erased += 1;
    } catch {
      // 1人の失敗で止めない。翌日にもう一度試す。
    }
  }
  return erased;
}
