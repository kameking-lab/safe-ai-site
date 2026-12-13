import Link from "next/link";
import { hasNarrative } from "@/lib/accident-news/public-record-display";
import type { SeriousCase } from "@/lib/accident-news/serious-cases";

export function FatalCaseNarrative({ item }: { item: SeriousCase }) {
  if (!hasNarrative(item)) return null;
  if (!item.detailPath) return item.description;
  return (
    <Link href={item.detailPath} prefetch={false} className="underline underline-offset-4">
      {item.description}
      <span className="ml-1 whitespace-nowrap text-xs font-bold text-sky-800">詳細と出典</span>
    </Link>
  );
}
