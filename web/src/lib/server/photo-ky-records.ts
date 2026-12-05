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
  for (;;) {
    const { data, error } = await db
      .from(table)
      .select("id,owner,photo_path,pdf_pages,participants")
      .or(expired)
      .limit(8);
    if (error) throw new Error("storage_unavailable");
    await Promise.all(data.map((row) => erasePhotoRecord(db, row)));
    deleted += data.length;
    if (data.length < 8) return deleted;
  }
}
