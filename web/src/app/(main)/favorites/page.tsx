import { WorkedExample } from "../_components/worked-example";
import type { Metadata } from "next";
import { Star } from "lucide-react";
import { PageContainer } from "@/components/layout";
import { PageJsonLd } from "@/components/page-json-ld";
import { FavoritesList } from "@/components/favorites/favorites-list";

const _title = "お気に入り (条文・通達)";
const _desc =
  "本端末で保存した労働安全衛生法の条文・通達のお気に入り一覧。報告書執筆や監督官対応時の参照に。データは端末内 (localStorage) のみに保持されます。";

export const metadata: Metadata = {
  alternates: { canonical: "/favorites" },
  title: _title,
  description: _desc,
  robots: { index: false, follow: false },
};

export default function FavoritesPage() {
  return (
    <>
      <PageJsonLd name={_title} description={_desc} path="/favorites" />
      <PageContainer width="prose" paddingY="default">
        <header className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            お気に入り (条文・通達)
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            条文の詳細や通達一覧で<Star className="inline h-3.5 w-3.5 align-[-2px] text-amber-500" aria-hidden="true" />を押した条文・通達がここに保存されます。
            最大 50 件まで端末内 (localStorage) に保持。
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            ※ サーバーには送信されません。本端末でのみ参照できます (機種変更時はエクスポート不可)。
          </p>
        </header>
        <FavoritesList />
        <WorkedExample
          title="報告書に引用する前の確認"
          example="同じ作業について条文と通達を保存したら、条文で対象業務を、通達で解釈の前提を確認します。報告書にはお気に入り画面のURLではなく、参照した資料名、条番号や文書番号、確認日を記録しましょう。"
          question="別のブラウザで一覧が空なのはなぜ？"
          answer="保存先はブラウザごとに分かれます。登録に使った端末とブラウザの同じプロフィールで開いてください。サイトデータを消去すると登録内容も失われることがあります。"
        />
      </PageContainer>
    </>
  );
}
