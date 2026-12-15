"use client";

import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import Link from "next/link";
import { useState } from "react";
import { FUNDING_SCHEMES } from "@/data/business-funding";
import {
  estimateReskillingCost,
  formatYen,
  type TrainingEstimateInput,
} from "@/lib/subsidy-calculator";

const fieldClass =
  "mt-1 min-h-[44px] w-full rounded-xl border border-slate-400 bg-white px-3 py-2 text-slate-950 focus-visible:ring-4 focus-visible:ring-emerald-700/30";
const INITIAL: TrainingEstimateInput = {
  companySize: "small",
  method: "classroom",
  hours: 10,
  eligibleCostPerPerson: 100_000,
  conditionsConfirmed: false,
};

export default function SubsidiesCalculatorPage() {
  const [input, setInput] = useState(INITIAL);
  const [result, setResult] = useState<ReturnType<typeof estimateReskillingCost>>(null);
  const scheme = FUNDING_SCHEMES.find((item) => item.id === "reskilling");
  function update<K extends keyof TrainingEstimateInput>(key: K, value: TrainingEstimateInput[K]) {
    setInput((previous) => ({ ...previous, [key]: value }));
    setResult(null);
  }
  const valid = estimateReskillingCost(input) !== null;
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      <h1 className="text-3xl font-black text-slate-950">研修の経費助成・参考試算</h1>
      <p className="mt-3 text-sm leading-6 text-slate-700">
        事業展開等リスキリング支援コースの、対象条件を確認済みの単一方法・非定額制の研修について1人分を試算します。申請資格や支給額の判定ではありません。
      </p>
      <p className="mt-2 text-sm text-slate-700">
        助成率・上限・端数処理の確認日：<time dateTime="2026-12-12">2026年12月12日</time>
        。計画届の提出日によって適用される要領が異なります。経過措置も含め、厚生労働省の改正案内を確認してください。
      </p>
      <p className="mt-3 text-sm leading-6 text-slate-700">
        建設労働者の法定教育は別コースです。設備補助やほかの研修制度は、人数・投資額だけでは試算できません。
      </p>
      <Link
        href="/subsidies"
        className="inline-flex min-h-[44px] items-center text-sm font-bold text-emerald-900 underline"
      >
        目的別の制度・必要条件を見る
      </Link>
      <form
        className="mt-4 space-y-4 rounded-2xl border border-slate-300 bg-white p-5"
        onSubmit={(event) => {
          event.preventDefault();
          setResult(estimateReskillingCost(input));
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-bold text-slate-900">
            企業区分（要領で確認）
            <select
              className={fieldClass}
              value={input.companySize}
              onChange={(event) =>
                update("companySize", event.target.value as TrainingEstimateInput["companySize"])
              }
            >
              <option value="small">中小企業</option>
              <option value="large">大企業</option>
            </select>
          </label>
          <label className="text-sm font-bold text-slate-900">
            訓練方法
            <select
              className={fieldClass}
              value={input.method}
              onChange={(event) =>
                update("method", event.target.value as TrainingEstimateInput["method"])
              }
            >
              <option value="classroom">対面・同時双方向のみ</option>
              <option value="elearning">eラーニングのみ（非定額制）</option>
              <option value="other">その他（併用・定額制・指定講座など）</option>
            </select>
          </label>
          <label className="text-sm font-bold text-slate-900">
            対象訓練時間（eラーニングは標準学習時間）
            <input
              className={fieldClass}
              type="number"
              min={10}
              step="any"
              required
              value={input.hours}
              onChange={(event) => update("hours", event.target.valueAsNumber)}
            />
          </label>
          <label className="text-sm font-bold text-slate-900">
            対象経費・1人分（円）
            <input
              className={fieldClass}
              type="number"
              min={1}
              step={1}
              required
              value={input.eligibleCostPerPerson}
              onChange={(event) => update("eligibleCostPerPerson", event.target.valueAsNumber)}
            />
          </label>
        </div>
        <p className="text-sm leading-6 text-slate-700">
          混合（対面＋eラーニング等）・通信制・定額制・専門実践教育訓練の指定講座は、この簡易試算の対象外です。上の「その他」を選び、公式窓口で個別の上限・条件を確認してください。
        </p>
        <p className="text-sm leading-6 text-slate-700">
          設備費・対象外の講座費用・値引き等を除いた、労働局で確認した対象経費を入力してください。掲載の60分・90分講習だけでは10時間要件を満たしません。
        </p>
        <label className="flex min-h-[44px] items-start gap-3 text-sm leading-6 text-slate-900">
          <input
            type="checkbox"
            className="mt-1 h-5 w-5 shrink-0"
            checked={input.conditionsConfirmed}
            onChange={(event) => update("conditionsConfirmed", event.target.checked)}
          />
          <span>
            雇用保険・DX等の事業計画・職務に直結する内容・事前の計画届・受講記録などの対象条件を公式窓口で確認済みです。eラーニングの場合は受講回数の制限と経過措置も確認済みです。
          </span>
        </label>
        <button
          type="submit"
          disabled={!valid}
          className="min-h-[44px] rounded-xl bg-emerald-800 px-5 py-3 text-sm font-black text-white disabled:bg-slate-200 disabled:text-slate-600 focus-visible:ring-4 focus-visible:ring-emerald-700/30"
        >
          1人分の参考額を計算する
        </button>
      </form>
      <div aria-live="polite" aria-atomic="true" className="mt-5">
        {result ? (
          <section className="rounded-2xl border border-emerald-800 bg-emerald-50 p-5">
            <h2 className="font-black text-slate-950">条件を満たす場合の参考額（1人分）</h2>
            <p className="mt-2 text-2xl font-black text-emerald-900">
              経費助成 {formatYen(result.amount)}
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-800">
              率 {result.rate * 100}%・助成上限 {formatYen(result.cap)}
              。対象経費から経費助成を引いた参考差額 {formatYen(result.remainingCost)}。
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-800">
              賃金助成は含みません。事業所の年度上限や他の訓練の受講状況により、実際の支給額は変わります。採択・支給を保証するものではありません。
            </p>
          </section>
        ) : (
          <p className="text-sm text-slate-700">対象条件の確認後に参考額を計算できます。</p>
        )}
      </div>
      <section className="mt-5 space-y-2 rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-800">
        <h2 className="font-black">計算式・前提と根拠</h2>
        <p>事業主が対象経費を全額負担し、受講者が1人の場合を想定します。対象経費に企業規模別の助成率を掛け、100円未満を切り捨てます。その算定額と助成上限のうち、小さい方が経費助成の参考額です。</p>
        <p>専門実践教育訓練の指定講座を除き、対面・同時双方向の上限は、10時間以上100時間未満、100時間以上200時間未満、200時間以上の区分で決まります。eラーニングの上限は時間区分によらず、企業規模で決まります。</p>
        <p>例えば中小企業で対面10時間、対象経費399,999円と仮定すると、75%を掛けた299,999.25円を299,900円に切り捨てます。上限300,000円を下回るため、参考差額は399,999円 − 299,900円 ＝ 100,099円です。</p>
        <p>賃金助成・事業所の年度上限・他の訓練による影響は計算に含めません。複数人をまとめて申請するときは、人数を掛けた金額と申請様式での算定額が異なる場合があります。</p>
        <a
          href="https://www.mhlw.go.jp/content/11800000/001686402.pdf#page=1"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center font-bold text-emerald-900 underline"
        >
          厚生労働省「様式第6-2号」第1面 4 経費助成額の算定（PDF・別タブ）
        </a>
      </section>
      <div className="mt-4 flex flex-wrap gap-x-5">
        {scheme?.sources.map((source) => (
          <a
            key={source.url}
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center text-sm font-bold text-emerald-900 underline"
          >
            {source.label}（別タブ）
          </a>
        ))}
        {!PUBLIC_COMMERCE_PAUSED && (
          <Link
            href="/services/automation#funding"
            className="inline-flex min-h-[44px] items-center text-sm font-bold text-emerald-900 underline"
          >
            研修・申請準備の相談を見る
          </Link>
        )}
      </div>
    </div>
  );
}
