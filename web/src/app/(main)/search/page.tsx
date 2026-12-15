import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PageJsonLd } from "@/components/page-json-ld";
import { SearchResults } from "./SearchResults";
import { SearchFallback, SearchPageHeader } from "./search-page-components";

const _title = "安全情報を横断検索";
const _desc = PUBLIC_COMMERCE_PAUSED
  ? "法令、事故、化学物質、資格、教育、KYT、実務ツールを横断検索。"
  : "法令、事故、化学物質、資格、教育、KYT、実務ツール、自動化サンプルを横断検索。主力機能・公式情報・サンプルを区別して表示します。";

export const metadata: Metadata = {
  title: _title,
  description: _desc,
  alternates: { canonical: "/search" },
  // サイト内検索の結果ページはクエリ毎の薄い重複ページを生むため noindex。
  // ただし follow にしてヒット先（判例/通達/物質詳細）へのクロールは通す。
  robots: { index: false, follow: true },
};

export default function SearchPage() {
  return (
    <>
      <PageJsonLd
        name={_title}
        description={_desc}
        path="/search"
      />
      <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">
        <SearchPageHeader />
        <Suspense fallback={<SearchFallback />}>
          <SearchResults />
        </Suspense>
        <section className="mx-auto my-6 max-w-3xl space-y-3 px-4 text-base leading-7 print:hidden">
          <h2 className="text-xl font-bold">探したい内容に合わせて検索語を変える</h2>
          <p>まず道具や作業の名前を一つ入れます。結果を見てから、事故の経緯を知りたいのか、教育で使う教材を探したいのかに合わせて開く先を選びます。</p>
          <p>例えば「脚立」で探して目的の情報が少なければ、起きたことを示す「転落」や、作業の種類を示す「高所作業」でも試します。</p>
          <details>
            <summary className="min-h-11 cursor-pointer py-2 font-bold">製品名で化学物質が見つからないときは？</summary>
            <p>手元の安全データシートで成分の名称を確認して検索します。成分の情報を製品全体の扱いに当てはめず、製品の資料とも照合してください。</p>
          </details>
        </section>
      </div>
    </>
  );
}
