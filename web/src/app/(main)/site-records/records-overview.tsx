"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ClipboardList, UserPlus, CalendarDays } from "lucide-react";
import { SAFETY_TONE, type SafetyTone } from "@/lib/design/safety-tone";
import { TONE_DEFAULT_ICON } from "@/components/ui/status-badge";
import { getPatrolList } from "@/lib/site-records/patrol-store";
import { getNearMissReports, openCount as nearMissOpen } from "@/lib/site-records/nearmiss-store";
import { getInspectionList } from "@/lib/site-records/inspection-store";
import { getCommitteeList } from "@/lib/site-records/committee-store";
import { getInductionList } from "@/lib/site-records/induction-store";
import { DailyActionsPanel } from "./daily-actions-panel";

type Overview = {
  patrolOpen: number;
  nearMissOpen: number;
  inspectionUnusable: number;
  committeeThisMonth: boolean;
  inductionThisMonth: number;
  hasAny: boolean;
};

function compute(): Overview {
  const ym = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  })();
  const patrol = getPatrolList();
  const inspections = getInspectionList();
  const committees = getCommitteeList();
  const inductions = getInductionList();
  const nearmiss = getNearMissReports();
  return {
    patrolOpen: patrol.reduce((sum, s) => sum + (s.openCount || 0), 0),
    nearMissOpen: nearMissOpen(nearmiss),
    inspectionUnusable: inspections.filter((s) => !s.usable).length,
    committeeThisMonth: committees.some((c) => c.date.startsWith(ym)),
    inductionThisMonth: inductions.filter((i) => i.date.startsWith(ym)).length,
    hasAny:
      patrol.length + inspections.length + committees.length + inductions.length + nearmiss.length > 0,
  };
}

export function RecordsOverview() {
  const [ov, setOv] = useState<Overview | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorageは描画後にのみ参照可（SSRハイドレーション差異回避）
    setOv(compute());
  }, []);

  // 未マウント（SSR/初回）は何も出さない＝レイアウトのちらつき回避。
  if (!ov) return null;

  // 記録がまだ1件も無い＝初見。17ツールの壁の前に「まず何から」を示す。
  if (!ov.hasAny) return <FirstVisitGuide />;

  // 共通視覚言語（柱0-0）: 赤=停止級（使用不可の機械）/ 黄=要対応 / 緑=良好
  const tiles: { label: string; value: string; href: string; tone: SafetyTone }[] = [
    { label: "未是正の指摘（パトロール）", value: `${ov.patrolOpen} 件`, href: "/site-records/patrol", tone: ov.patrolOpen > 0 ? "warning" : "safe" },
    { label: "対応中のヒヤリハット", value: `${ov.nearMissOpen} 件`, href: "/site-records/near-miss", tone: ov.nearMissOpen > 0 ? "warning" : "safe" },
    { label: "使用不可の機械（点検）", value: `${ov.inspectionUnusable} 件`, href: "/site-records/inspection", tone: ov.inspectionUnusable > 0 ? "danger" : "safe" },
    { label: "今月の安全衛生委員会", value: ov.committeeThisMonth ? "開催済" : "未開催", href: "/site-records/committee", tone: ov.committeeThisMonth ? "safe" : "warning" },
  ];

  return (
    <>
    <DailyActionsPanel />
    <section className="mt-2 rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <h2 className="mb-2 text-sm font-bold text-slate-700">この端末の記録の状況（今日・今月）</h2>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {tiles.map((t) => {
          const tone = SAFETY_TONE[t.tone];
          const Icon = TONE_DEFAULT_ICON[t.tone];
          return (
            <Link
              key={t.label}
              href={t.href}
              className={`rounded-xl border bg-white p-3 transition hover:shadow-sm ${tone.border}`}
            >
              <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                <Icon className={`h-3.5 w-3.5 shrink-0 ${tone.icon}`} aria-hidden="true" />
                {t.label}
              </span>
              <span className={`mt-1 block text-2xl font-bold leading-tight ${tone.text}`}>{t.value}</span>
            </Link>
          );
        })}
      </div>
      {ov.inductionThisMonth > 0 && (
        <p className="mt-2 text-[11px] text-slate-500">今月の新規入場者 受入教育: {ov.inductionThisMonth} 件記録済み</p>
      )}
    </section>
    </>
  );
}

const FIRST_STEPS = [
  { title: "KY用紙", href: "/ky/paper", icon: ClipboardList },
  { title: "受入教育", href: "/site-records/induction", icon: UserPlus },
  { title: "年間カレンダー", href: "/site-records/calendar", icon: CalendarDays },
] as const;

function FirstVisitGuide() {
  return (
    <nav aria-label="よく使う記録" className="mt-2 grid gap-2 sm:grid-cols-3">
      {FIRST_STEPS.map(({ title, href, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className="ui-press inline-flex min-h-11 items-center gap-2 rounded-xl border border-emerald-200 bg-white px-3 text-sm font-bold text-slate-900 hover:bg-emerald-50"
        >
          <Icon className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          {title}
        </Link>
      ))}
    </nav>
  );
}
