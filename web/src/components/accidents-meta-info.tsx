"use client";

import { AlertTriangle, BarChart3 } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";

interface AccidentsMetaInfoProps {
  total: number;
  mhlw: number;
}

export function AccidentsMetaInfo({ total, mhlw }: AccidentsMetaInfoProps) {
  const { language } = useLanguage();
  const isEn = language === "en";
  return (
    <>
      <span className="flex w-fit max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs leading-5 text-slate-600">
        <strong className="whitespace-nowrap">{isEn ? `${total} ${total === 1 ? "case" : "cases"}` : `収録 ${total}件`}</strong>
        <span className="whitespace-nowrap font-semibold text-emerald-700">
          {isEn
            ? `primary-source verified ${mhlw}`
            : `一次資料照合済み ${mhlw}`}
        </span>
      </span>
    </>
  );
}

export function AccidentsMetaCaption() {
  const { language } = useLanguage();
  const isEn = language === "en";
  return (
    <p className="mt-1 text-xs leading-5 text-slate-600">
      {isEn
        ? "Search and totals include only cases checked against individual MHLW records. Unverified and hypothetical cases are excluded. "
        : "厚生労働省の個票と本文を照合した事例だけを収録しています。未照合の事例と想定例は検索・集計から除外しています。"}
      <a href="https://anzeninfo.mhlw.go.jp/jirei/sai_100620.html" className="underline hover:text-slate-700">
        {isEn ? "MHLW No.100620 (checked 2026-12-12)" : "厚生労働省 No.100620（2026年12月12日確認）"}
      </a>{" "}
      <a href="/about/data-sources" className="underline hover:text-slate-700">
        {isEn ? "Data sources" : "データソース一覧"}
      </a>
    </p>
  );
}

export function AccidentsPreliminaryBanner() {
  const { language } = useLanguage();
  const isEn = language === "en";
  return (
    <p className="mt-1 rounded-md border border-orange-200 bg-orange-50 px-2.5 py-1.5 text-[11px] text-orange-800">
      <AlertTriangle className="mr-1 inline h-3.5 w-3.5 align-[-2px]" aria-hidden="true" />
      <strong>
        {isEn
          ? "2025-2026 cases include preliminary values."
          : "2025〜2026年の事例は速報値を含みます。"}
      </strong>{" "}
      {isEn
        ? "Representative pattern cases based on Reiwa 7 preliminary (684 industry-wide fatalities, March 2026 tally) and Reiwa 8 preliminary (April 2026 tally). Individual records (worker injury/illness reports, R07 open data) are not yet public — see the "
        : "令和7年速報（全産業死亡684人・2026年3月集計）および令和8年速報（2026年4月集計）に基づく代表パターン事例です。確定個票（労働者死傷病報告 R07オープンデータ）は未公開のため、"}
      <a
        href="https://anzeninfo.mhlw.go.jp/information/sokuhou.html"
        target="_blank"
        rel="noopener noreferrer"
        className="underline"
      >
        {isEn ? "MHLW preliminary page" : "厚労省速報ページ"}
      </a>
      {isEn ? " for the latest tallies." : "で最新集計値をご確認ください。"}
    </p>
  );
}

export function AccidentsAnalyticsBanner({ totalLabel }: { totalLabel: string }) {
  const { language } = useLanguage();
  const isEn = language === "en";
  return (
    <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-emerald-900 sm:text-base">
            <BarChart3 className="mr-1 inline h-4 w-4 align-[-2px]" aria-hidden="true" />
            {isEn ? "Accident analytics dashboard" : "事故分析ダッシュボード"}
          </p>
          <p className="mt-0.5 text-[11px] text-emerald-800 sm:text-xs">
            {isEn
              ? `Filter ${totalLabel} cases by 12 dimensions, including year, month, industry, accident type, region, and workplace size.`
              : `収録 ${totalLabel} 件を、年・月・業種・事故種類・地域・規模など12種類の条件で分析。`}
          </p>
        </div>
        <a
          href="/accidents-analytics"
          className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 sm:text-sm"
        >
          {isEn ? "Open dashboard →" : "ダッシュボードを開く →"}
        </a>
      </div>
    </div>
  );
}
