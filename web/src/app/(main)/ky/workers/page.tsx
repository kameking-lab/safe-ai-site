import type { Metadata } from "next";
import { Suspense } from "react";
import { WorkersMasterClient } from "@/components/ky/workers-master-client";
import { PageSkeleton } from "@/components/skeleton";
import { ogImageUrl } from "@/lib/og-url";
import { PageJsonLd } from "@/components/page-json-ld";

const TITLE = "作業員マスター｜KY用紙の署名を選ぶだけに";
const DESC =
  "現場の作業員を一度登録すれば、KY用紙の参加者をチェックで選べます。氏名・所属・必要資格を端末に保存。毎朝の手入力をなくし、朝礼を速くします。";

export const metadata: Metadata = {
  title: TITLE,
  description: DESC,
  alternates: { canonical: "/ky/workers" },
  openGraph: {
    title: TITLE,
    description: DESC,
    images: [{ url: ogImageUrl(TITLE, DESC), width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    images: [ogImageUrl(TITLE, DESC)],
  },
};

export default function KyWorkersPage() {
  return (
    <>
      <PageJsonLd name="作業員マスター" description={DESC} path="/ky/workers" />
      <Suspense fallback={<PageSkeleton label="作業員マスターを読み込み中" />}>
        <WorkersMasterClient />
      </Suspense>
      <section className="mx-auto my-6 max-w-3xl space-y-3 px-4 text-base leading-7 print:hidden">
        <h2 className="text-xl font-bold">参加者の取り違えを防ぐには</h2>
        <p>氏名と所属を照合して登録し、当日は実際に朝礼に参加した人を呼名してから選びます。端末を共用する場合は、登録や閲覧を担当する人を決めておきます。</p>
        <p>同じ姓の人が別の協力会社から来ている場合は、所属を含めて本人に確認します。応援が終わった人を前日のまま参加者に含めていないかも見直します。</p>
        <details>
          <summary className="min-h-11 cursor-pointer py-2 font-bold">登録すれば本人の確認も済む？</summary>
          <p>台帳は入力の手間を減らすためのものです。出席や対策の理解、資格の確認はそれぞれ現場で行ってください。</p>
        </details>
      </section>
    </>
  );
}
