import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageJsonLd } from "@/components/page-json-ld";
import { SafetyImageLibraryClient } from "@/components/safety-image-library/safety-image-library-client";
import {
  getSafetyImageCategory,
  SAFETY_IMAGE_CATEGORIES,
  SAFETY_IMAGE_LIBRARY_CARD_THEMES,
  SAFETY_IMAGE_LIBRARY_PATH,
  SAFETY_IMAGE_THEMES,
  type SafetyImageCategory,
} from "@/data/safety-image-library";
import { withSiteOpenGraph, withSiteTwitter } from "@/lib/seo-metadata";

const selectionGuide = {
  "protective-equipment": {
    example: "着用する人が装備を選ぶ場面を思い浮かべます。飛散物に備える区画なら、保護メガネとゴーグルのどちらが指定されているかを作業手順書で確認してから図を選びます。",
    question: "複数の保護具が必要なときは？",
    answer: "入口には必要な品目の一覧を置き、個別の工程で追加する装備はその手前で示すと、着け替える場所が分かります。",
  },
  "entry-prohibition": {
    example: "禁止したい行動を先に決めます。歩行者を通して車だけを止める入口には「車両進入禁止」、点検中の機器を動かしてほしくない場合には「操作禁止」のように、対象を絞ります。",
    question: "禁止区域の先に目的地がある場合は？",
    answer: "手前の分岐で迂回先や受付場所を示します。禁止の看板だけを見て別の危険な入口へ回り込む人がいないか確かめます。",
  },
  "hazard-warning": {
    example: "危険がどこから来るかを見て選びます。通路の上で部材を扱うなら「落下物注意」、低い梁に頭をぶつけるおそれがあるなら「頭上注意」が候補です。",
    question: "注意を促すだけでよいか迷ったら？",
    answer: "人を通してよい場所かを先に責任者と確認します。立入りを止める場所では、区画や通行規制を整え、境界で禁止の意思を伝えます。",
  },
  "work-status": {
    example: "機械の前に来た交代者が次の行動を決められる表示を選びます。「点検中」と「点検済」では受け取り方が変わるので、表示を替える条件と担当を決めます。",
    question: "作業が翌日に延びたら？",
    answer: "残った作業と再開の連絡先を交代者に引き継ぎ、入口と機器本体で異なる状態を示していないか見比べます。",
  },
  "traffic-guidance": {
    example: "構内図で歩行者と運転者の経路を別々になぞります。門では車両の出入りを歩行者に知らせ、構内の交差点では運転者に停止位置を知らせるなど、見る人ごとに選びます。",
    question: "昼間は読めても夜に見えないときは？",
    answer: "夜勤の担当者と照明の向きや車のライトの反射を確認します。掲示位置を変えるときは他の案内が隠れないかも見直します。",
  },
  "editable-numeric": {
    example: "入力前に対象物、値の出典、単位をそろえます。例えば高さ制限では、入口の見た目だけで値を決めず、経路を管理する担当者が指定した値を確認します。",
    question: "印刷前に何を読み合わせる？",
    answer: "元資料を持つ人と出力を読む人に分かれ、桁、小数点、単位、対象区間を順に照合します。仮の値や古い連絡先が残っていれば掲示を保留します。",
  },
  "heat-emergency": {
    example: "状況を知らせる表示と目的地を示す案内を使い分けます。暑さの情報は作業前に集まる場所に、救護所の案内はそこへ向かう分岐と到着地点に配置する例があります。",
    question: "場所や値が変わるものはどう管理する？",
    answer: "暑さの測定値には時刻と場所を添え、救急用品を移したら案内をたどって現物まで行けるか、初めて来た人と確かめます。",
  },
} satisfies Record<SafetyImageCategory, { example: string; question: string; answer: string }>;

type PageProps = { params: Promise<{ category: string }> };
export const dynamicParams = false;

export function generateStaticParams() {
  return SAFETY_IMAGE_CATEGORIES.map((category) => ({ category: category.id }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const category = getSafetyImageCategory((await params).category);
  if (!category) return {};
  const path = `${SAFETY_IMAGE_LIBRARY_PATH}/category/${category.id}`;
  const count = SAFETY_IMAGE_THEMES.filter((theme) => theme.category === category.id).length;
  const title = PUBLIC_COMMERCE_PAUSED ? `${category.label}｜現場安全看板を編集` : `${category.label}｜現場安全看板を無料編集`;
  const description = `${category.description} オリジナル${count}点を、文字編集・5言語・JPEG・PNG・PDF・市場サイズで利用できます。`;
  const first = SAFETY_IMAGE_THEMES.find((theme) => theme.category === category.id);
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: { index: true, follow: true },
    openGraph: withSiteOpenGraph(path, {
      title,
      description,
      type: "website",
      images: first ? [{ url: first.previewPath, width: 720, height: first.orientation === "portrait" ? 1080 : 720, alt: `${first.title}の安全看板イラスト` }] : undefined,
    }),
    twitter: withSiteTwitter({ title, description, images: first ? [first.previewPath] : undefined }),
  };
}

export default async function SafetyImageCategoryPage({ params }: PageProps) {
  const category = getSafetyImageCategory((await params).category);
  if (!category) notFound();
  const guide = selectionGuide[category.id];
  const themes = SAFETY_IMAGE_THEMES.filter((theme) => theme.category === category.id);
  const path = `${SAFETY_IMAGE_LIBRARY_PATH}/category/${category.id}`;
  return (
    <div className="pb-16">
      <PageJsonLd name={category.label} description={`${category.description} ${themes.length}点を公開しています。`} path={path} />
      <header className="border-b border-emerald-100 bg-gradient-to-br from-emerald-50 via-white to-sky-50 px-4 py-8 sm:px-6 dark:border-emerald-950 dark:from-slate-950 dark:to-emerald-950">
        <div className="mx-auto max-w-7xl">
          <Link href={SAFETY_IMAGE_LIBRARY_PATH} className="inline-flex min-h-11 items-center gap-1 text-sm font-black text-emerald-800 underline underline-offset-4 dark:text-emerald-300">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />現場安全看板ライブラリへ
          </Link>
          <p className="mt-3 text-sm font-black text-emerald-800 dark:text-emerald-300">{themes.length}点</p>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-950 sm:text-5xl dark:text-white">{category.label}</h1>
          <p className="mt-3 max-w-3xl text-base font-bold leading-7 text-slate-700 dark:text-slate-200">{category.description}</p>
          <section className="mt-5 max-w-3xl leading-7 print:hidden">
            <h2 className="text-lg font-bold">看板の選び方</h2>
            <p>{guide.example}</p>
            <details>
              <summary className="min-h-11 cursor-pointer py-2 font-bold">{guide.question}</summary>
              <p>{guide.answer}</p>
            </details>
          </section>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
        <SafetyImageLibraryClient themes={SAFETY_IMAGE_LIBRARY_CARD_THEMES} initialCategory={category.id as SafetyImageCategory} />
      </div>
    </div>
  );
}
