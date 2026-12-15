import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { notFound } from "next/navigation";
import {
  PUBLIC_VISUAL_KY_SCENARIOS,
  VISUAL_KY_CATEGORY_DEFINITIONS,
  getVisualKyCategory,
  type VisualKyCategory,
} from "@/data/visual-ky";

const discussionPrompts = {
  "fall": "床が続いているように見えて、実は端になっている場所はどこでしょう。荷物を抱えたときの視界も想像してください。",
  "heavy-equipment": "運転席から見えにくい人を探しましょう。車両が向きを変えると、誰の立ち位置が危険になりますか。",
  "load-handling": "荷が動き出したとき、手や体の逃げ場がなくなる隙間を指してみましょう。合図が伝わらない場面も考えます。",
  "electrical": "電源から作業場所まで配線をたどりましょう。水や車輪が近づく場所があれば、誰に何を確認しますか。",
  "fire-explosion": "火花が飛ぶ先と、燃えやすい物がある場所を別々に探します。仕切りの向こう側で確認したいことは何ですか。",
  "chemical": "容器から別の器に移す場面を想像してください。飛び散りや蒸気が届く相手と、ラベルや安全データシートで確かめたい点を挙げます。",
  "heat": "日陰が時間とともに移ったら、誰の負担が増えるでしょう。具合の悪さを周囲に伝えにくい場所も探します。",
  "trip": "通路を逆から歩いたつもりで見直しましょう。荷物で足元が隠れたときに気付けない障害物はどれですか。",
  "high-work-platform": "作業床が上がる先と地上の車体周辺を分けて見ます。上と下で互いの動きが見えなくなるのはどんなときですか。",
  "scaffold": "昇降口から作業場所まで指でたどりましょう。資材を持って移動するとき、通りにくい部分や足元が見えにくい場所はありますか。",
  "stepladder": "道具を持つ手と体の向きを見てください。もう少し先に手を伸ばしたくなる作業なら、作業方法をどう変えますか。",
  "lone-work": "作業者から連絡が途絶えたら、最初に誰が気付きますか。応援に行く人が場所を特定できる目印も探しましょう。",
  "newcomer": "初めて入った人が通路と作業域を取り違えそうな地点はどこですか。案内する側と入場する側に分かれて説明してみましょう。",
  "night": "照明の後ろにできる影や、強い光で見えにくくなる人を探します。昼間と同じ合図が相手に伝わるでしょうか。",
  "traffic": "歩行者と車両の進路をそれぞれなぞります。交差する手前で、相手の姿を最初に確認できる場所はどこですか。",
} satisfies Record<VisualKyCategory, string>;

const HUB_PATH = "/training/visual-ky";

export function generateStaticParams() {
  return VISUAL_KY_CATEGORY_DEFINITIONS.map((item) => ({
    category: item.id,
  }));
}

export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category: raw } = await params;
  const definition = VISUAL_KY_CATEGORY_DEFINITIONS.find(
    (item) => item.id === raw,
  );
  if (!definition) return {};
  return {
    title: `${definition.label}のKYTイラスト・危険予知問題`,
    description: `${definition.description}${PUBLIC_COMMERCE_PAUSED ? "" : "無料の"}ビジュアルKYT問題を選び、危険の理由と優先対策を学べます。`,
    alternates: { canonical: HUB_PATH },
    robots: { index: false, follow: true },
  };
}

export default async function VisualKyCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category: raw } = await params;
  const category = VISUAL_KY_CATEGORY_DEFINITIONS.find(
    (item) => item.id === raw,
  );
  if (!category) notFound();
  const scenarios = PUBLIC_VISUAL_KY_SCENARIOS.filter((scenario) =>
    scenario.categoryTags.includes(raw as VisualKyCategory),
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href={HUB_PATH}
        className="inline-flex min-h-11 items-center gap-2 font-bold text-teal-800 underline decoration-2 underline-offset-4 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-300 dark:text-teal-300"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        分野の一覧へ
      </Link>
      <header className="mt-5 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-950 sm:p-8">
        <p className="text-xs font-black tracking-[0.16em] text-teal-800 uppercase dark:text-teal-300">
          Visual KYT category
        </p>
        <h1 className="mt-2 text-3xl font-black text-slate-950 dark:text-white">
          {category.label}のKYT
        </h1>
        <p className="mt-3 max-w-3xl leading-7 text-slate-700 dark:text-slate-200">
          {category.description}
        </p>
        <h2 className="mt-4 font-bold">朝礼での問いかけ例</h2>
        <p className="mt-1 max-w-3xl leading-7">
          {discussionPrompts[category.id]}
        </p>
        <p className="mt-2 max-w-3xl leading-7">
          自分たちの作業に近い絵を選び、まず各自で気になる箇所を指します。解説を読んだら、絵と今日の現場の違いを一つ挙げ、作業前に誰が何を確かめるか決めましょう。
        </p>
      </header>
      <section aria-labelledby="category-problems" className="mt-8">
        <h2 id="category-problems" className="text-2xl font-black text-slate-950 dark:text-white">
          {scenarios.length}問から選ぶ
        </h2>
        <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {scenarios.map((scenario, index) => {
            const primary = getVisualKyCategory(scenario.category);
            return (
              <article
                key={scenario.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950"
              >
                <Link
                  href={`${HUB_PATH}/${scenario.slug}`}
                  className="block focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-teal-300"
                >
                  <div className="relative aspect-video">
                    <Image
                      src={scenario.image.src}
                      alt={scenario.image.alt}
                      fill
                      priority={index === 0}
                      loading={index === 0 ? "eager" : "lazy"}
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover"
                    />
                    <span
                      className="absolute left-3 top-3 rounded-full px-3 py-2 text-xs font-black text-slate-950"
                      style={{
                        backgroundColor: primary.paleColor,
                        borderColor: primary.color,
                        borderWidth: 1,
                      }}
                    >
                      {primary.label}
                    </span>
                  </div>
                  <div className="p-5">
                    <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                      {scenario.id} · {scenario.difficulty} · {scenario.estimatedMinutes}分
                    </p>
                    <h2 className="mt-2 text-lg font-black text-slate-950 dark:text-white">
                      {scenario.shortTitle}
                    </h2>
                    <span className="mt-4 inline-flex items-center gap-1 font-bold text-teal-800 dark:text-teal-300">
                      問題を始める
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
