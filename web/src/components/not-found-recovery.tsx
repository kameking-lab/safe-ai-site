import Link from "next/link";
import { isPublicRouteAvailable } from "@/lib/public-content-policy";

const destinations = [
  ["/risk", "今日の安全"], ["/ky", "KY用紙"],
  ["/laws", "法令一覧"], ["/circulars", "通達"],
  ["/accident-news", "国内の死亡事故速報"], ["/fatal-accidents", "死亡事故データベース"],
  ["/chemical-ra", "化学物質RA"], ["/chatbot", "安衛法チャット"],
  ["/training/safety-seminars", "安全研修ライブラリ"], ["/contact", "お問い合わせ"],
] as const;

export function NotFoundRecovery() {
  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-portal-border bg-portal-surface p-5 shadow-sm sm:p-8">
      <p className="text-sm font-bold text-brand-primary">404 Not Found</p>
      <h1 className="mt-2 text-xl font-bold sm:text-2xl">ページが見つかりません</h1>
      <p className="mt-3 text-sm leading-relaxed">
        ページが移動したか、URLに誤りがある可能性があります。用語や資料名で検索するか、サイトマップから目的のページをお探しください。
      </p>
      <div className="mt-5 grid gap-2 sm:grid-cols-2">
        <Link href="/search" prefetch={false} className="inline-flex min-h-11 items-center justify-center rounded-lg bg-emerald-800 font-bold text-white hover:bg-emerald-900">
          サイト内を検索
        </Link>
        <Link href="/site-map" prefetch={false} className="inline-flex min-h-11 items-center justify-center rounded-lg border border-current font-bold text-brand-primary hover:underline">
          サイトマップ
        </Link>
      </div>
      <nav aria-label="主要機能" className="mt-6">
        <h2 className="font-bold">よく使う機能・窓口</h2>
        <ul className="mt-2 grid gap-x-4 sm:grid-cols-2">
          {destinations.filter(([href]) => isPublicRouteAvailable(href)).map(([href, label]) => (
            <li key={href}>
              <Link href={href} prefetch={false} className="flex min-h-11 items-center justify-between gap-2 border-b border-portal-border py-2 text-sm font-semibold hover:underline">
                {label}<span aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/" prefetch={false} className="mt-3 inline-flex min-h-11 items-center font-bold text-brand-primary underline underline-offset-4">
          トップへ戻る
        </Link>
      </nav>
    </div>
  );
}
