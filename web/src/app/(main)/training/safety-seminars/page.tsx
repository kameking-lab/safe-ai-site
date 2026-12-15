import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
} from "lucide-react";
import { PageJsonLd } from "@/components/page-json-ld";
import { PublishedSeminarList } from "./published-seminar-list";
import { TrainingLibrarySwitcher } from "@/components/training/training-library-switcher";
import {
  PUBLISHED_SAFETY_SEMINARS,
  SAFETY_SEMINAR_HUB_PATH,
} from "@/data/safety-seminars/themes";
import {
  withSiteOpenGraph,
  withSiteTwitter,
} from "@/lib/seo-metadata";

const TITLE = "安全研修ライブラリ｜現場で使える社内安全研修";
const DESCRIPTION =
  PUBLIC_COMMERCE_PAUSED ? "統計と一次資料に基づく社内安全研修で、安全管理の基本から個別災害の防止まで学べます。スライド、PowerPoint、PDFを利用できます。" : "統計と一次資料に基づく社内安全研修を、スライド、PowerPoint、PDFで利用できます。安全管理の基本から個別災害の防止まで、公開教材を無料で活用できます。";

type SearchParams = Promise<
  Record<string, string | string[] | undefined>
>;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const query = await searchParams;
  const hasQuery = Object.keys(query).length > 0;

  return {
    title: TITLE,
    description: DESCRIPTION,
    alternates: { canonical: SAFETY_SEMINAR_HUB_PATH },
    robots: hasQuery
      ? { index: false, follow: true }
      : { index: true, follow: true },
    openGraph: withSiteOpenGraph(SAFETY_SEMINAR_HUB_PATH, {
      title: TITLE,
      description: DESCRIPTION,
    }),
    twitter: withSiteTwitter({
      title: TITLE,
      description: DESCRIPTION,
    }),
  };
}

export default function SafetySeminarLibraryPage() {
  return (
    <>
      <PageJsonLd
        name="安全研修ライブラリ"
        description={DESCRIPTION}
        path={SAFETY_SEMINAR_HUB_PATH}
        keywords={["社内安全研修", "安全教育", "労働災害防止"]}
      />

      <div className="overflow-hidden bg-[#f8f5ed] text-slate-950 dark:bg-slate-950 dark:text-white">
        <section
          aria-labelledby="safety-seminar-library-title"
          className="border-b-2 border-slate-900 px-4 py-4 sm:px-6 sm:py-5 dark:border-slate-600"
        >
          <div className="mx-auto max-w-6xl">
            <h1
              id="safety-seminar-library-title"
              className="max-w-4xl text-3xl font-black tracking-[-.04em] sm:text-5xl"
            >
              安全研修ライブラリ
            </h1>
            <p className="mt-2 max-w-3xl text-base font-semibold leading-7 text-slate-700 dark:text-slate-200">
              統計と一次資料から、現場で確認するポイントを学ぶ社内安全研修です。
            </p>
          </div>
        </section>

        <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-5">
          <section aria-labelledby="published-seminars-title">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2
                  id="published-seminars-title"
                  className="mt-1 text-3xl font-black tracking-tight"
                >
                  公開教材
                </h2>
              </div>
            </div>

            <p className="mt-4 text-sm font-bold leading-6 text-slate-700 dark:text-slate-200">
              この教材は社内安全研修用です。法定の特別教育等を代替するものではありません。
            </p>
            <PublishedSeminarList seminars={PUBLISHED_SAFETY_SEMINARS} />
          </section>

          <div className="my-4"><TrainingLibrarySwitcher current="safety" /></div>
              {!PUBLIC_COMMERCE_PAUSED && (
                <Link
                  href="/contact?category=training&theme=training-materials"
                  prefetch={false}
                  data-inquiry-category="training"
                  data-inquiry-position="topic"
                  className="ui-press inline-flex min-h-11 items-center gap-2 rounded-xl bg-slate-950 px-5 py-3 text-sm font-black text-white hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-700/30 dark:bg-emerald-300 dark:text-slate-950 dark:hover:bg-emerald-200"
                >
                  カスタマイズ相談
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              )}
          {!PUBLIC_COMMERCE_PAUSED && (
            <Link href="/services/training" prefetch={false} className="ml-3 inline-flex min-h-11 items-center text-sm font-bold underline underline-offset-4">
              出張安全教育の内容と料金を見る
            </Link>
          )}
          <section aria-labelledby="safety-training-usage" className="mt-14 rounded-2xl border border-slate-300 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
            <h2 id="safety-training-usage" className="text-2xl font-black">現場に合わせて教材を使う手順</h2>
            <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm leading-7">
              <li>受講者の作業と経験に合う公開教材を選び、担当者がスライドの出典と確認時点を読みます。現場の設備・作業手順との違いを先に書き出します。</li>
              <li>教材の事例を見て「自分たちの作業ならどこで起きるか」を話し合います。災害の名前を覚えるだけで終わらせず、作業開始前に確かめる条件を一つ選びます。</li>
              <li>確認クイズがある教材は、答えだけでなく理由を振り返ります。理解が分かれた点は教材の出典へ戻り、現場で誰が何を確認するかを決めます。</li>
            </ol>
            <p className="mt-4 text-sm leading-7 text-slate-700 dark:text-slate-200">
              朝礼では全編を急いで読むより、作業に関係するスライドを選び、最後に確認行動を共有する使い方ができます。配布する場合は各教材ページで提供形式と利用条件を確認してください。
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
