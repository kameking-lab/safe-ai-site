"use client";
import Link from "next/link";
import { createContext, useContext } from "react";
import { PRO_MONTHLY_PRICE_YEN, proStartHref } from "@/lib/pro-start";
export const ProPurchasePresentationContext = createContext<{
  price:string|null;
  busy:boolean;
  retry:boolean;
  message?:string;
  start:()=>Promise<unknown>;
}|undefined>(undefined);

/**
 * 無料枠に当たった所に出す購入の入口。主ボタンは1つだけ。
 * ウェブでは決済ページへ進み、アプリでは登録なしで App Store の購入シートを開く。
 */
export function ProUpsellCard({
  message,
  returnTo,
  className = "",
}: {
  message: string;
  returnTo: string;
  className?: string;
}) {
  const native = useContext(ProPurchasePresentationContext);
  const buttonClass="mt-2 flex min-h-11 w-full items-center justify-center rounded-xl bg-emerald-600 px-4 text-base font-bold text-white hover:bg-emerald-700";
  return (
    <div
      role="alert"
      data-pro-upsell=""
      className={`rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-slate-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-50 ${className}`}
    >
      <p className="font-semibold">{message}</p>
      {/* アプリの Pro はアプリで提供している範囲だけを書く（購入画面の説明と一致させる）。 */}
      <p className="mt-1">{native ? "Pro：法令AIチャット1日50回、アプリの警報10地点と通知。ウェブとアプリで合算します。" : "Pro：写真からKY・記録3年保管、法令AIチャット、事故の原因と対策のAI、AIで整える音声入力。ウェブとアプリで共通です。"}</p>
      {native ? <button type="button" data-pro-start="" aria-disabled={native.busy || undefined} className={buttonClass} onClick={()=>void native.start()}>
        {native.busy?"購入を準備中…":native.retry?"再試行":native.price?`月額${native.price}で続ける`:"月額プランで続ける"}
      </button> : <Link href={proStartHref(returnTo)} data-pro-start="" className={buttonClass}>
        { `月額${PRO_MONTHLY_PRICE_YEN.toLocaleString("ja-JP")}円で続ける` }
      </Link>}
      {native?.message ? <p role="status" className="mt-1 text-xs">{native.message}</p> : null}
      <p className="mt-1.5 text-[11px] leading-4 text-slate-600 dark:text-emerald-200">
        1か月ごとの自動更新・いつでも解約できます。全体の月間AI原価上限による生成停止があります。
        <Link href="/pricing/terms" className="underline">条件・特商法表示</Link>・
        <Link href="/terms" className="underline">利用規約</Link>・<Link href="/privacy" className="underline">プライバシーポリシー</Link>
      </p>
      {/* アプリは登録なしで購入できる（App Store 5.1.1(v)）。ログインは任意で、ほかの端末と共有するため。 */}
      <p className="mt-1 text-[11px] leading-4 text-slate-600 dark:text-emerald-200">{native ? "ログインすると、ほかの端末やウェブでも使えます。" : "購入済みの方は、購入したときと同じ方法（Google / Apple）でログインしてください。"}</p>
    </div>
  );
}
