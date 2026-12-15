import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import type { Metadata } from "next";
import Link from "next/link";
import { auth } from "@/auth";
import { getCloudOwnerId } from "@/lib/server/cloud-owner";
import { getEntitlement } from "@/lib/mobile/billing-service";
import { isKyCloudConfigured } from "@/lib/supabase/server";
import { PhotoKy } from "@/components/ky-photo/photo-ky";
import { photoKyCss } from "@/components/ky-photo/photo-critical-css";
import { JsonLd, howToSchema } from "@/components/json-ld";
import { PageJsonLd } from "@/components/page-json-ld";
import { legacyKyTarget } from "@/lib/ky/creator-redirect";
import { isCanonicalAreaId } from "@/lib/area/official-area-resolver";

const title = "KYを作る｜危険・対策候補とKY用紙PDF";
const description = "写真・文章・声から危険と対策を選び、参加者と確認してKY用紙をPDFで保存できます。文章・声はログインせずに使えます。";

export const metadata: Metadata = {
  title, description, alternates: { canonical: "/ky" },
};

export default async function KyPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  // The previous editor owns structured handoffs and the existing local registry.
  const legacyQuery = new URL(legacyKyTarget(params), "https://www.anzen-ai-portal.jp").searchParams;
  legacyQuery.delete("area");
  if (legacyQuery.size) {
    const { default: KyPaperDraftsPage } = await import("./drafts/page");
    return <KyPaperDraftsPage />;
  }

  const mode = params.mode === "photo" || params.mode === "voice" || params.mode === "text" ? params.mode : null;
  const areaId = typeof params.area === "string" && isCanonicalAreaId(params.area) ? params.area : null;
  const session = await auth({ identityOnly: true });
  const id = session?.user?.id;
  const [scope, rights] = id
    ? await Promise.all([getCloudOwnerId(), PUBLIC_COMMERCE_PAUSED ? null : getEntitlement(id, { snapshot: true }).catch(() => null)])
    : [null, null];
  return (
    <>
      <style>{photoKyCss}</style>
      <PageJsonLd name={title} description={description} path="/ky" hideVisibleBreadcrumb />
      <JsonLd schema={howToSchema({
        name: "KY（危険予知）の作り方",
        description,
        url: "https://www.anzen-ai-portal.jp/ky",
        steps: [
          { name: "入れる", text: "写真、文章、声で作業内容を入力する。" },
          { name: "選ぶ", text: "現場の危険と対策を選び、必要な箇所を直す。" },
          { name: "確認", text: "危険と対策を参加者と確認する。" },
          { name: "完成", text: "確認したKY用紙をPDFで保存、印刷、共有する。" },
        ],
      })} />
      <PhotoKy key={scope ?? "local"} scope={scope} initialMode={mode} initialAreaId={areaId}
        initialHistory={params.view === "records"}
        pro={PUBLIC_COMMERCE_PAUSED || (rights?.plan === "pro" && rights.syncState === "verified")} cloud={!!scope && isKyCloudConfigured()} />
      <section className="mx-auto my-6 max-w-3xl space-y-3 px-4 text-base leading-7 print:hidden">
        <h2 className="text-xl font-bold">写真に写らない危険を補う</h2>
        <p>撮影した場所で、作業が始まると何が動くかを参加者に聞きます。時間帯、隣の班の作業、写真の外から入る人や車を文章や声で補ってください。</p>
        <p>例えば、空の搬入口の写真には午後の納品車は写りません。「午後は納品車が後退する。荷受け担当が歩行者の迂回先を案内し、通路の確保を確認する」と、時間と役割を加えます。</p>
        <details>
          <summary className="min-h-11 cursor-pointer py-2 font-bold">候補が現場と違う場合は？</summary>
          <p>該当しない候補を外し、実際の危険と対策を組にして書き直します。未確認の作業条件は責任者に確かめてから参加者と読み合わせます。</p>
        </details>
      </section>
      {!PUBLIC_COMMERCE_PAUSED && (
        <nav aria-label="KYの関連サービス" className="mx-auto flex max-w-6xl flex-wrap gap-x-5 px-4 py-3 text-sm font-bold print:hidden">
          <Link href="/services/training" prefetch={false} className="inline-flex min-h-11 items-center underline underline-offset-4">KY・朝礼の出張講習</Link>
          <Link href="/services/automation" prefetch={false} className="inline-flex min-h-11 items-center underline underline-offset-4">KY・点検帳票の自動化支援</Link>
        </nav>
      )}
      <noscript>
        <style>{`[data-ky-creator] { display: none !important; }`}</style>
        <Link href="/ky/drafts">印刷用のKY用紙を開く</Link>
      </noscript>
    </>
  );
}
