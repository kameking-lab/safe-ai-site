import { getServiceSupabase } from "@/lib/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";

export const table = "ky_photo_records";
export const bucket = "ky-photo";
type AssetRow = {
  id: string;
  owner: string;
  photo_path: string;
  pdf_pages: string[];
  participants: { path: string }[];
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
    ...row.participants.map((p) => p.path),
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
  for (let round = 0; round < 1000; round++) {
    const { data, error } = await db
      .from(table)
      .select("id,owner,photo_path,pdf_pages,participants")
      .eq("owner", owner)
      .limit(20);
    if (error) throw new Error("storage_unavailable");
    if (!data.length) break;
    await Promise.all(data.map((row) => erasePhotoRecord(db, row)));
  }
  const areas = await db.from("ky_photo_areas").delete().eq("owner", owner);
  if (areas.error) throw new Error("storage_unavailable");
}
