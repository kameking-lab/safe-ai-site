import Link from "next/link";
import { ChevronRight } from "lucide-react";

const guides = [
  { href: "/guides/ky-sheet", label: "KY用紙の記入例" },
  { href: "/guides/chemical-ra-create-simple", label: "化学物質リスクアセスメントの進め方" },
  { href: "/guides/safety-signage", label: "現場の掲示画面の使い方" },
];

export function SafetyGuideLinks({ compact = false }: { compact?: boolean }) {
  return (
    <nav aria-labelledby="safety-guide-links-heading" className={compact ? "flex flex-wrap items-center gap-x-5 py-2" : "border-t border-portal-border py-4"}>
      <h2 id="safety-guide-links-heading" className="text-base font-bold text-slate-900 dark:text-slate-100">
        現場の安全ガイド
      </h2>
      <ul className="mt-1 flex flex-wrap gap-x-5">
        {guides.map(({ href, label }) => (
          <li key={href} className="max-sm:basis-full">
            <Link href={href} prefetch={false} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-emerald-800 underline underline-offset-4 hover:text-emerald-950 dark:text-[#a8dc95] dark:hover:text-[#d1efc6]">
              {label}
              <ChevronRight className="h-4 w-4 shrink-0 md:hidden" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
