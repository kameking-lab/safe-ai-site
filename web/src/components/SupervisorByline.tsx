import Link from "next/link";
import { PUBLIC_OPERATOR } from "@/lib/public-operator";

/** 公開ページで共通利用する編集主体とプロジェクト監修の表記。 */
export const SUPERVISOR_NAME = `運営・開発・監修：${PUBLIC_OPERATOR}`;

export function SupervisorByline({
  className = "text-emerald-700 hover:underline",
}: {
  className?: string;
}) {
  return (
    <Link href="/about/project-story" className={className}>
      {SUPERVISOR_NAME}
    </Link>
  );
}
