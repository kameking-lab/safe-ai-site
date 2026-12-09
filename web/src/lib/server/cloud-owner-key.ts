import { createHash } from "node:crypto";

/** 利用者IDから、クラウドの記録の持ち主の鍵を作る（getCloudOwnerId と同じ形）。退会の処理でも使う。 */
export function cloudOwnerFor(userId: string): string {
  return `user_${createHash("sha256").update(userId.trim(), "utf8").digest("base64url")}`;
}
