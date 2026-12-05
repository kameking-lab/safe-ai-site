import Link from "next/link";
import { PageContainer } from "@/components/layout";
import { FREE_DAILY_CHAT, FREE_DAILY_KY_PHOTO, PRO_DAILY_CHAT, PRO_DAILY_KY_PHOTO, PRO_MONTHLY_PRICE_YEN } from "@/lib/pro-start";
import { proSalesStatus } from "@/lib/mobile/pro-sales-gate";
import { connection } from "next/server";

/** 料金ページ。主ボタンは1つ。条件は1行だけで、詳細は /pricing/terms。 */
export async function ProOffer() {
  await connection();
  const sales=await proSalesStatus().catch(()=>({paused:true,message:'Proの受付状況を確認できません。時間をおいてお試しください。'}));
  return (
    <PageContainer width="narrow" className="py-10 sm:py-14">
      <div className="mx-auto max-w-md rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">安全AI Pro</h1>
        <ul className="mt-4 grid gap-2 text-left text-sm leading-6 text-slate-800">
          <li><b>写真からKY</b>　1日{PRO_DAILY_KY_PHOTO}回（無料は{FREE_DAILY_KY_PHOTO}回）・記録を3年保管</li>
          <li><b>法律をAIに聞く</b>　1日{PRO_DAILY_CHAT}回（無料は{FREE_DAILY_CHAT}回）</li>
          <li><b>事故の原因と対策</b>　AIが3つ考える</li>
          <li><b>音声入力</b>　AIで整えて入力</li>
          <li><b>アプリ</b>　警報10地点と通知</li>
        </ul>
        {sales.paused?<p role="status" className="mt-5 rounded-xl bg-slate-100 p-4 text-sm font-semibold text-slate-800">{sales.message}</p>:<Link
          href="/pricing/start"
          data-pro-start=""
          className="mt-5 flex min-h-12 w-full items-center justify-center rounded-xl bg-emerald-600 px-4 text-base font-bold text-white hover:bg-emerald-700"
        >
          月額{PRO_MONTHLY_PRICE_YEN.toLocaleString("ja-JP")}円で続ける
        </Link>}
        <p className="mt-2 text-[11px] leading-4 text-slate-500">
          1か月ごとの自動更新・いつでも解約できます。
          <Link href="/pricing/terms" className="underline">条件・特商法表示</Link>・
          <Link href="/terms" className="underline">利用規約</Link>
        </p>
        <p className="mt-1 text-[11px] leading-4 text-slate-500">購入済みの方は、購入したときと同じ方法（Google / Apple）でログインしてください。</p>
      </div>
    </PageContainer>
  );
}
