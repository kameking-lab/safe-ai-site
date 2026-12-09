import { permanentRedirect } from "next/navigation";
import { legacyKyTarget } from "@/lib/ky/creator-redirect";

export default async function LegacyKyPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  permanentRedirect(legacyKyTarget(await searchParams, "photo"));
}
