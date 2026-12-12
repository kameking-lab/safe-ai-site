import { NotFoundRecovery } from "@/components/not-found-recovery";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ページが見つかりません",
  description: "お探しのページは見つかりませんでした。",
  robots: { index: false, follow: false },
  alternates: { canonical: null as unknown as string },
};

export default function NotFound() {
  return (
    <div className="px-4 py-10">
      <NotFoundRecovery />
    </div>
  );
}
