"use client";

import { HomeScreen } from "@/components/home-screen";
import { TranslatedPageHeader } from "@/components/translated-page-header";
// C-1: 一覧コンポーネントは laws ページ側で import して HomeScreen に注入する。
// home-screen が静的 import すると /accidents のバンドルにも同梱されるため。
import { LawRevisionList } from "@/components/law-revision-list";
import type { LawRevision } from "@/lib/types/domain";

export function LawsPageClient({
  initialRevisions,
  showHeader = true,
}: {
  initialRevisions?: LawRevision[];
  showHeader?: boolean;
}) {
  // C-1: ?tab= は HomeScreen がマウント後に window.location から復元する。
  // useSearchParams をここで呼ぶと静的プリレンダーが Suspense フォールバックへ
  // 落ち、/laws 本文全体がクライアント差し替えになる（LCP/CLS悪化）。
  // 法改正一覧の初期データは server page から受け取る（バンドル同梱の回避）。
  return (
    <HomeScreen variant="laws" initialRevisions={initialRevisions} LawsListComponent={LawRevisionList}>
      {showHeader ? (
        <TranslatedPageHeader
          titleJa="法改正一覧"
          titleEn="Law Updates"
          descriptionJa="施行日、対象者、今やることを確認できます。"
          descriptionEn="Check effective dates, affected roles, and required actions."
          iconName="Scale"
          iconColor="blue"
        />
      ) : null}
    </HomeScreen>
  );
}
