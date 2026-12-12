import type { LucideIcon } from "lucide-react";
import {
  BookOpen,
  CalendarClock,
  Compass,
  FileText,
  MessageSquare,
  Network,
  Search,
} from "lucide-react";
import { SITE_STATS } from "@/data/site-stats";

type LawHubNavProps = {
  current: "law-navi" | "laws" | "law-search" | "law-hierarchy" | "circulars" | "glossary" | "chatbot";
};

// P1-H: 各タブが何のためにあるか初見で分からない問題を、tooltip と現在タブ下の
// 説明文で解消する。説明はホバー時の title 属性と、アクティブタブ直下の
// 補助テキストで二重に提供する。
// 柱0: アイコンファースト＝ラベルを読まなくても絵で行き先が分かる。タップ対象44px。
const NAV_ITEMS: {
  id: LawHubNavProps["current"];
  href: string;
  label: string;
  icon: LucideIcon;
  description: string;
}[] = [
  { id: "law-navi", href: "/law-navi", label: "法令ナビ", icon: Compass, description: "分野別・現場の言葉（爪のやつ／35条／別表第3）から条文の原文へ最短で着地" },
  { id: "laws", href: "/laws", label: "法改正一覧", icon: CalendarClock, description: "施行日カウントダウン付きの改正カレンダー（時系列ビュー）" },
  { id: "law-search", href: "/law-search", label: "条文検索", icon: Search, description: "サイト収録条文を検索し、e-Gov正本へ移動" },
  { id: "law-hierarchy", href: "/law-hierarchy", label: "法令体系", icon: Network, description: "法→政令→省令→告示の階層構造を俯瞰" },
  { id: "circulars", href: "https://www.mhlw.go.jp/hourei/", label: "公式通達検索", icon: FileText, description: `個別原文確認済みは現在${SITE_STATS.mhlwNoticeCount}件。厚労省の正本検索を開く` },
  { id: "glossary", href: "/glossary", label: "用語集", icon: BookOpen, description: "労働安全衛生の用語を辞書形式で解説" },
  { id: "chatbot", href: "/chatbot", label: "AIチャット", icon: MessageSquare, description: "条文番号と出典付きで自然文の質問に回答" },
];

export function LawHubNav({ current }: LawHubNavProps) {
  // 通達一覧には公式検索への案内がある。外部サイトを現在地として表示しない。
  const items = current === "circulars" ? NAV_ITEMS.filter((item) => item.id !== current) : NAV_ITEMS;
  const active = items.find((it) => it.id === current);
  return (
    <nav
      aria-label="法令ツールナビ"
      className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8"
    >
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
        <div className="flex flex-wrap gap-2">
          <span className="self-center mr-1 text-[11px] font-bold text-slate-500">法令まわり：</span>
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.id}
                href={item.href}
                aria-current={item.id === current ? "page" : undefined}
                title={`${item.label} — ${item.description}`}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition ${
                  item.id === current
                    ? "bg-blue-600 text-white"
                    : "border border-slate-300 bg-white text-slate-700 hover:border-blue-300 hover:text-blue-700"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {item.label}
              </a>
            );
          })}
        </div>
        {/* P1-H/CR2-S1: 法令ナビ・条文検索・横断検索の三者使い分けは、モバイルで不可視な
            title 属性のツールチップだけに頼らず、常時表示のキャプションでも明示する。 */}
        <p className="mt-2 text-[11px] leading-snug text-slate-500">
          <span className="font-semibold text-slate-600">使い分け：</span>
          法令ナビ＝分野・現場ことばから読む／条文検索＝収録条文から正本を探す／
          <a href="/search" className="text-blue-700 underline underline-offset-2 hover:text-blue-800">
            サイト内横断検索
          </a>
          ＝事故・通達・化学物質も含め全部から探す。
        </p>
        {active && (
          <p className="mt-1.5 text-[11px] leading-snug text-slate-600">
            <span className="font-semibold text-slate-700">{active.label}：</span>
            {active.description}
          </p>
        )}
      </div>
    </nav>
  );
}
