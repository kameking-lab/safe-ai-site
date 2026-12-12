import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";

export type BreadcrumbItem = {
  name: string;
  href?: string;
};

/**
 * Visible breadcrumb navigation.
 * Mirrors BreadcrumbList JSON-LD data as a visible <nav> for users and crawlers.
 */
export function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
  if (!items.length) return null;
  return (
    <nav aria-label="パンくずリスト" className="mb-3 flex flex-wrap items-center gap-1 text-xs text-portal-muted">
      <Link
        href="/"
        prefetch={false}
        className="flex min-h-[44px] min-w-11 items-center justify-center gap-0.5 rounded-[var(--radius-sm)] px-1 py-0.5 hover:bg-portal-surface-emphasis hover:text-brand-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-primary/25"
        aria-label="ホーム"
      >
        <Home className="h-3 w-3" aria-hidden="true" />
      </Link>
      {items.map((item, i) => {
        const isLast = i === items.length - 1;
        return (
          <span key={i} className="flex min-w-0 items-center gap-1 [overflow-wrap:anywhere]">
            <ChevronRight className="h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
            {isLast || !item.href ? (
              <span className="font-medium dark:text-slate-200 text-slate-700" aria-current={isLast ? "page" : undefined}>
                {item.name}
              </span>
            ) : (
              <Link
                href={item.href}
                prefetch={false}
                className="inline-flex min-h-[44px] items-center rounded-[var(--radius-sm)] px-2 py-0.5 hover:bg-portal-surface-emphasis hover:text-brand-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-primary/25"
              >
                {item.name}
              </Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}
