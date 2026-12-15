import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { PageJsonLd } from "@/components/page-json-ld";
import { SafetyImageLibraryClient } from "@/components/safety-image-library/safety-image-library-client";
import { SafetySignCustomization } from "@/components/safety-image-library/safety-sign-customization";
import {
  SAFETY_IMAGE_LIBRARY_PATH,
  SAFETY_IMAGE_LIBRARY_RIGHTS_PATH,
  SAFETY_IMAGE_LIBRARY_CARD_THEMES,
} from "@/data/safety-image-library";
import { withSiteOpenGraph, withSiteTwitter } from "@/lib/seo-metadata";

const TITLE = PUBLIC_COMMERCE_PAUSED ? "現場安全看板ライブラリ｜文字編集・多言語ダウンロード" : "現場安全看板ライブラリ｜文字編集・多言語・無料ダウンロード";
const DESCRIPTION =
  "建設現場で実際に使われるテーマを調査して制作した安全看板100点。縦横を選び、日本語を先頭に最大5言語を1枚へ表示。JPEG・PNG・PDFで利用できます。";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: SAFETY_IMAGE_LIBRARY_PATH },
  robots: { index: true, follow: true },
  openGraph: withSiteOpenGraph(SAFETY_IMAGE_LIBRARY_PATH, {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    images: [{
      url: "/safety-images/library/previews/helmet-required.webp",
      width: 720,
      height: 1080,
      alt: "保護帽着用を表す安全AIポータル制作の安全看板イラスト",
    }],
  }),
  twitter: withSiteTwitter({
    title: TITLE,
    description: DESCRIPTION,
    images: ["/safety-images/library/previews/helmet-required.webp"],
  }),
};

export default function SafetyImageLibraryPage() {
  return (
    <div className="pb-16">
      <PageJsonLd name="現場安全看板ライブラリ" description={DESCRIPTION} path={SAFETY_IMAGE_LIBRARY_PATH} />
      <header className="border-b border-emerald-100 bg-gradient-to-br from-emerald-50 via-white to-sky-50 px-4 py-5 sm:px-6 dark:border-emerald-950 dark:from-slate-950 dark:via-slate-950 dark:to-emerald-950">
        <div className="mx-auto max-w-7xl">
          <h1 className="text-2xl font-black tracking-tight text-slate-950 sm:text-4xl dark:text-white">
            現場安全看板ライブラリ
          </h1>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6">
        <div id="library" className="scroll-mt-24">
          <SafetyImageLibraryClient themes={SAFETY_IMAGE_LIBRARY_CARD_THEMES} />
        </div>

        <section className="mx-auto my-6 max-w-3xl space-y-3 px-4 text-base leading-7 print:hidden">
          <h2 className="text-xl font-bold">印刷前に試したい読み合わせ</h2>
          <p>看板を使う場所と、見た人に取ってほしい行動を決めます。絵を選び、掲示する言語と文言を整えたら、実際の設置場所で試し刷りを見てください。</p>
          <p>例えば搬入口で歩行者を別の入口に案内するなら、車両への指示と紛らわしくないか、歩いて来た人に「どこから入りますか」と聞いてみます。</p>
          <details>
            <summary className="min-h-11 cursor-pointer py-2 font-bold">多言語にすると文字が小さくなるときは？</summary>
            <p>伝える行動を絞り、必要なら掲示を分けます。各言語を読む人に意味と改行位置を確認してもらい、正式な標識が必要な場所ではその要件も別途確認します。</p>
          </details>
        </section>
        <section className="mt-10 grid gap-5 rounded-3xl border border-emerald-200 bg-emerald-50 p-5 sm:grid-cols-[1fr_auto] sm:items-center sm:p-7 dark:border-emerald-900 dark:bg-emerald-950">
          <div>
            <p className="flex items-center gap-2 font-black text-emerald-950 dark:text-emerald-100">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />安全AIポータル作成／商用利用可／加工可
            </p>
            <p className="mt-2 text-sm font-bold leading-6 text-emerald-900 dark:text-emerald-200">
              現場掲示、施工計画書、作業手順書、報告書、教育資料へ利用できます。
            </p>
          </div>
          <Link href={SAFETY_IMAGE_LIBRARY_RIGHTS_PATH} className="inline-flex min-h-11 items-center justify-center rounded-lg border border-emerald-800 bg-white px-4 text-sm font-black text-emerald-900 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-200 dark:bg-slate-950 dark:text-emerald-100">
            利用条件
          </Link>
        </section>

        <div className="mt-8"><SafetySignCustomization /></div>
      </div>
    </div>
  );
}
