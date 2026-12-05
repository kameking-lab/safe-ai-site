import type { Metadata } from "next";
import { auth } from "@/auth";
import { getCloudOwnerId } from "@/lib/server/cloud-owner";
import { getEntitlement } from "@/lib/mobile/billing-service";
import { isKyCloudConfigured } from "@/lib/supabase/server";
import { PhotoKy } from "@/components/ky-photo/photo-ky";

export const metadata: Metadata = {
  title: "写真から危険予知を作る",
  description:
    "現場写真や作業の説明から危険と対策を3組選び、参加確認を含むKY記録を作成します。",
  alternates: { canonical: "/ky/photo" },
};
export default async function Page() {
  const session = await auth({ identityOnly: true });
  const id = session?.user?.id;
  const rights = id
    ? await getEntitlement(id, { snapshot: true }).catch(() => null)
    : null;
  return (
    <PhotoKy
      key={id ?? "sample"}
      scope={id ? await getCloudOwnerId() : null}
      pro={rights?.plan === "pro" && rights.syncState === "verified"}
      cloud={isKyCloudConfigured()}
    />
  );
}
