"use client";

import { publicRelatedLinks } from "./related-links";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useLanguage } from "@/contexts/language-context";

type Translatable = string | { ja: string; en: string };

export type RelatedPage = {
  href: string;
  label: Translatable;
  description: Translatable;
  /** Tailwind color theme key */
  color: "blue" | "emerald" | "orange" | "sky" | "amber" | "purple" | "rose";
  cta: Translatable;
};

const COLOR_MAP: Record<
  RelatedPage["color"],
  { card: string; badge: string; btn: string }
> = {
  blue: {
    card: "border-blue-200 bg-blue-50",
    badge: "bg-blue-100 text-blue-700",
    btn: "bg-blue-700 hover:bg-blue-800 text-white",
  },
  emerald: {
    card: "border-emerald-200 bg-emerald-50",
    badge: "bg-emerald-100 text-emerald-700",
    btn: "bg-emerald-700 hover:bg-emerald-800 text-white",
  },
  orange: {
    card: "border-orange-200 bg-orange-50",
    badge: "bg-orange-100 text-orange-700",
    btn: "bg-orange-700 hover:bg-orange-800 text-white",
  },
  sky: {
    card: "border-sky-200 bg-sky-50",
    badge: "bg-sky-100 text-sky-700",
    btn: "bg-sky-700 hover:bg-sky-800 text-white",
  },
  amber: {
    card: "border-amber-200 bg-amber-50",
    badge: "bg-amber-100 text-amber-700",
    btn: "bg-amber-800 hover:bg-amber-900 text-white",
  },
  purple: {
    card: "border-purple-200 bg-purple-50",
    badge: "bg-purple-100 text-purple-700",
    btn: "bg-purple-700 hover:bg-purple-800 text-white",
  },
  rose: {
    card: "border-rose-200 bg-rose-50",
    badge: "bg-rose-100 text-rose-700",
    btn: "bg-rose-700 hover:bg-rose-800 text-white",
  },
};

function resolveText(value: Translatable, isEn: boolean): string {
  if (typeof value === "string") return value;
  return isEn ? value.en : value.ja;
}

interface RelatedPageCardsProps {
  pages: RelatedPage[];
  heading?: Translatable;
}

export function RelatedPageCards({ pages, heading }: RelatedPageCardsProps) {
  const { language } = useLanguage();
  const visible = publicRelatedLinks(pages, usePathname());
  if (!visible.length) return null;
  const columns = visible.length === 1 ? "sm:grid-cols-1" : visible.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3";
  const isEn = language === "en";
  const resolvedHeading = heading
    ? resolveText(heading, isEn)
    : isEn
      ? "Related features"
      : "関連機能";
  return (
    <section className="mx-auto max-w-7xl px-4 pb-8 pt-2" aria-label={resolvedHeading}>
      <p className="mb-3 text-xs font-bold uppercase tracking-widest text-slate-600 dark:text-slate-300">
        {resolvedHeading}
      </p>
      <div className={`grid grid-cols-1 gap-3 ${columns}`}>
        {visible.map((page) => {
          const c = COLOR_MAP[page.color];
          return (
            <div
              key={page.href}
              className={`flex flex-col justify-between rounded-xl border p-4 transition-shadow hover:shadow-md ${c.card}`}
            >
              <div>
                <span
                  className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${c.badge}`}
                >
                  {resolveText(page.label, isEn)}
                </span>
                <p className="mt-2 text-xs leading-5 text-slate-700">
                  {resolveText(page.description, isEn)}
                </p>
              </div>
              <Link
                href={page.href}
                prefetch={false}
                className={`mt-3 inline-flex min-h-11 items-center justify-center rounded-md px-3 py-2 text-center text-xs font-semibold transition-colors ${c.btn}`}
              >
                {resolveText(page.cta, isEn)} →
              </Link>
            </div>
          );
        })}
      </div>
    </section>
  );
}
