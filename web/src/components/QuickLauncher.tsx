import Link from "next/link";
import { ClipboardList, Search, Bot, Cloud, FlaskConical, HardHat, Thermometer } from "lucide-react";

const tasks = [
  { label: "気象警報を確認", detail: "現場の地域を選び、警報の発表時刻と日予報の取得時刻を確認します。", href: "/risk", icon: Cloud },
  { label: "事故事例を検索", detail: "似た作業の事例を選び、現場との共通点を班で話します。", href: "/accidents", icon: Search },
  { label: "今日のKYを書く", detail: "危険がある場所と、誰がどんな対策を取るかを記録します。", href: "/ky", icon: ClipboardList },
] as const;

const SHORTCUTS = [
  {
    label: "法令をAIに聞く",
    href: "/chatbot",
    icon: <Bot size={26} aria-hidden="true" />,
  },
  {
    label: "化学物質検索",
    href: "/chemical-database",
    icon: <FlaskConical size={26} aria-hidden="true" />,
  },
  {
    label: "安全衛生教育",
    href: "/education/tokubetsu/fullharness",
    icon: <HardHat size={26} aria-hidden="true" />,
  },
  {
    label: "熱中症WBGT",
    href: "/heat-illness-prevention",
    icon: <Thermometer size={26} aria-hidden="true" />,
  },
];

export function QuickLauncher() {
  return (
    <div>
      <ol className="grid gap-3 md:grid-cols-3">
        {tasks.map(({ href, label, detail, icon: Icon }, index) => (
          <li key={href}>
            <Link href={href} prefetch={false} className="group flex h-full items-start gap-3 rounded-2xl bg-emerald-900 p-5 text-white hover:bg-emerald-800 md:flex-col">
              <Icon size={28} className="shrink-0 text-emerald-200" aria-hidden="true" />
              <span>
                <strong className="text-lg group-hover:underline">{index + 1}. {label}</strong>
                <span className="mt-1 block text-sm leading-6 text-emerald-50">{detail}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <div className="mt-6">
        <h2 className="mb-3 text-lg font-bold">作業に合わせて調べる</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
          {SHORTCUTS.map((s) => (
            <Link
              key={`${s.href}-${s.label}`}
              href={s.href}
              className="flex flex-col items-center gap-2 rounded-xl border border-slate-200 bg-white px-2 py-4 text-center text-slate-700 shadow-sm transition hover:bg-slate-50 active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <span className="text-slate-500 dark:text-slate-400">{s.icon}</span>
              <span className="text-sm font-semibold leading-tight">{s.label}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
