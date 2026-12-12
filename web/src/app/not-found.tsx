import { NotFoundRecovery } from "@/components/not-found-recovery";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ページが見つかりません",
  description: "お探しのページは見つかりませんでした。サイト内の横断検索か、主要機能のリンクから目的のページへお進みください。",
  robots: { index: false, follow: false },
  // 存在しないURLをホームの重複URLとして扱わせない。
  alternates: { canonical: null as unknown as string },
};

export default function NotFound() {
  return (
    <main id="main-content" className="px-4 py-10">
      <NotFoundRecovery />
    </main>
  );
}
