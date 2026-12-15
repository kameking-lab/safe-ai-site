import { isCommercePausedPath, PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import Link from "next/link";
import { ArrowRight, ExternalLink, ShieldCheck } from "lucide-react";

export type RoleAction = {
  href: string;
  label: string;
  description: string;
  priority?: "primary" | "secondary";
};

type RoleActionPortalProps = {
  children: React.ReactNode;
  roleLabel: string;
  heading: string;
  introduction: string;
  actions: readonly RoleAction[];
};

export function RoleActionPortal({
  children,
  roleLabel,
  heading,
  introduction,
  actions: allActions,
}: RoleActionPortalProps) {
  const actions = allActions.filter(({ href }) => !isCommercePausedPath(href));
  const primary = actions.find((action) => action.priority === "primary");
  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <header className="rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-sky-50 p-6 sm:p-10">
        <p className="text-xs font-bold tracking-widest text-emerald-800">
          {roleLabel}
        </p>
        <h1 className="mt-3 max-w-4xl text-3xl font-extrabold leading-tight text-slate-950 sm:text-4xl">
          {heading}
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-7 text-slate-700">
          {introduction}
        </p>
        {primary && (
          <div className="mt-5">
            <Link
              href={primary.href}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 font-bold text-white hover:bg-emerald-900"
            >
              {primary.label}
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
            <p className="mt-2 text-sm leading-6 text-slate-700">{primary.description}</p>
          </div>
        )}
      </header>

      <section aria-labelledby="role-actions-title">
        <h2 id="role-actions-title" className="text-2xl font-bold text-slate-950 dark:text-white">
          目的から始める
        </h2>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {actions.filter((action) => action !== primary).map((action) => (
            <li key={action.href}>
              <Link
                href={action.href}
                prefetch={false}
                className="group block h-full min-h-32 rounded-2xl border border-slate-300 bg-white p-5 hover:border-emerald-700 dark:bg-slate-900"
              >
                <span className="flex items-center justify-between gap-2 font-bold text-emerald-900 group-hover:underline dark:text-emerald-200">
                  {action.label}
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </span>
                <span className="mt-2 block text-sm leading-6 text-slate-700 dark:text-slate-200">
                  {action.description}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <nav aria-label="その他の探し方" className="mt-3 flex flex-wrap gap-x-6 font-bold underline underline-offset-4">
          {!actions.some((action) => action.href === "/risk") && (
            <Link href="/risk" className="inline-flex min-h-11 items-center">地域別の気象情報</Link>
          )}
          <Link href="/search" className="inline-flex min-h-11 items-center">サイト横断検索</Link>
          <Link href="/features" className="inline-flex min-h-11 items-center">全機能から探す</Link>
        </nav>
      </section>

      {children}

      <section
        aria-labelledby="role-trust-title"
        className="rounded-2xl border border-amber-300 bg-amber-50 p-5"
      >
        <div className="flex items-start gap-3">
          <ShieldCheck
            className="mt-0.5 h-6 w-6 shrink-0 text-amber-800"
            aria-hidden="true"
          />
          <div>
            <h2 id="role-trust-title" className="text-lg font-bold text-amber-950">
              判断前に一次資料と現場条件を確認
            </h2>
            <p className="mt-2 text-sm leading-6 text-amber-950">
              このポータルの検索・要約・入力補助は公式情報の代替ではありません。
              出典、適用日、対象業種・人数・作業条件を公式原文で確認し、資格・法令・中止基準・緊急対応は責任者または専門家が決定してください。
              根拠を再確認できない機能は公開導線から停止しています。
            </p>
            <div className="mt-3 flex flex-wrap gap-3">
              <Link
                href="/about/quality"
                className="inline-flex min-h-11 items-center rounded-lg border border-amber-500 bg-white px-4 py-2 text-sm font-bold text-amber-950"
              >
                情報品質と更新状態
              </Link>
              <a
                href="https://elaws.e-gov.go.jp/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-amber-500 bg-white px-4 py-2 text-sm font-bold text-amber-950"
              >
                e-Gov法令検索
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {!PUBLIC_COMMERCE_PAUSED && (
        <section className="rounded-2xl border border-sky-300 bg-sky-50 p-5">
          <h2 className="text-lg font-bold text-sky-950">
            安全衛生業務の整理・自動化を相談
          </h2>
          <p className="mt-2 text-sm leading-6 text-sky-950">
            Excel集計、帳票、教育資料、通知手順などの対応範囲、料金、現在の受付状況を確認できます。
            相談本文や連絡先をanalyticsへ送信せず、受信設定が不完全な場合は送信を停止します。
          </p>
          <Link
            href="/services/automation#consult-form"
            className="mt-3 inline-flex min-h-11 items-center rounded-lg bg-sky-800 px-4 py-2 text-sm font-bold text-white hover:bg-sky-900"
          >
            業務自動化を相談する
          </Link>
        </section>
      )}
    </div>
  );
}
