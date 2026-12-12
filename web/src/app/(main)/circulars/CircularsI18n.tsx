"use client";

import { useLanguage } from "@/contexts/language-context";

export function CircularsHeader({ count }: { count: number }) {
  const { language } = useLanguage();
  const isEn = language === "en";
  return (
    <header className="mb-5">
      <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
        {isEn
          ? "MHLW directives, notices, and guidelines"
          : "厚労省通達・告示・指針 一覧"}
      </h1>
      <p className="mt-2 text-sm leading-6 text-slate-700">
        {isEn
          ? `This list only includes documents checked against the original (${count}). Search by title or document number. For other documents, see the ministry database below.`
          : `原文と照合した文書${count}件が検索対象です。件名や文書番号の一部を入力するか、種類や発出年で絞り込めます。`}
      </p>
    </header>
  );
}
