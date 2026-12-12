"use client";

import { useState } from "react";
import { Activity, Droplet } from "lucide-react";
import { calculateWBGT, canEstimateWetBulb, WBGT_INPUT_LIMITS } from "@/lib/wbgt-engine";
import { CollapsibleDetail } from "@/components/ui/collapsible-detail";

const DEFAULTS = {
  airTempC: 32,
  humidity: 70,
  globeTempC: "",
  hasSolarLoad: true,
};

export function WbgtCalculatorClient() {
  const [form, setForm] = useState(DEFAULTS);
  const { airTempC, humidity } = WBGT_INPUT_LIMITS;
  const validWeather = canEstimateWetBulb(form.airTempC, form.humidity);
  const globeTempC = form.globeTempC === "" ? NaN : Number(form.globeTempC);
  const result = validWeather && Number.isFinite(globeTempC)
    ? calculateWBGT({ ...form, globeTempC })
    : null;

  function handleReset() {
    setForm(DEFAULTS);
  }

  return (
    <div className="space-y-6">
      <section role="status" className="rounded-2xl border-2 border-sky-300 bg-sky-50 p-5 text-sky-950">
        <p className="text-sm font-bold">参考推定値（実測WBGTではありません）</p>
        {result ? (
          <p className="mt-1 text-4xl font-black tabular-nums">{result.wbgt.toFixed(1)} °C</p>
        ) : !validWeather ? (
          <p className="mt-2 font-bold">
            気温は{airTempC.min}〜{airTempC.max}°C、相対湿度は{humidity.min}〜{humidity.max}%の範囲で入力してください。
          </p>
        ) : (
          <p className="mt-2 font-bold">実測した黒球温度を入力してください。未測定の場合は計算できません。</p>
        )}
        <p className="mt-3 text-sm leading-6">
          標準海面気圧を仮定し、自然湿球温度の代わりに気温と相対湿度から求めた湿球温度を使います。
          この値から作業中止、休憩時間、飲水量を決めたり、日次記録へ実測値として転記したりしないでください。
        </p>
        <a className="mt-3 inline-flex min-h-11 items-center font-bold underline" href="https://neccyusho.mhlw.go.jp/" target="_blank" rel="noopener noreferrer">
          厚生労働省「職場における熱中症予防情報」で確認
        </a>
      </section>

      <section
        aria-labelledby="wbgt-input-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm print:hidden"
      >
        <h2
          id="wbgt-input-heading"
          className="flex items-center gap-2 text-base font-bold text-slate-900"
        >
          <Activity className="h-5 w-5 text-orange-600" aria-hidden="true" />
          入力条件
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          教育用の参考計算です。作業判断にはJIS適合のWBGT計による現場実測値を使用してください。
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <NumberField
            label="気温 (°C)"
            value={form.airTempC}
            step={0.1}
            stepBy={0.5}
            {...airTempC}
            onChange={(v) => setForm((s) => ({ ...s, airTempC: v }))}
          />
          <NumberField
            label="相対湿度 (%)"
            value={form.humidity}
            step={1}
            stepBy={5}
            {...humidity}
            onChange={(v) => setForm((s) => ({ ...s, humidity: v }))}
          />
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              黒球温度 (°C)
            </label>
            <input
              type="number"
              inputMode="decimal"
              step={0.1}
              aria-label="黒球温度 (°C)"
              value={form.globeTempC}
              onChange={(e) =>
                setForm((s) => ({ ...s, globeTempC: e.target.value }))
              }
              className="mt-1 h-11 w-full rounded-md border border-slate-300 px-3 text-base focus:border-orange-400 focus:outline-none focus:ring-1 focus:ring-orange-400"
              required
              autoComplete="off"
            />
          </div>
          <label className="block text-xs font-semibold text-slate-700">
            日射の有無
            <select
              value={form.hasSolarLoad ? "sun" : "shade"}
              onChange={(e) => setForm((s) => ({ ...s, hasSolarLoad: e.target.value === "sun" }))}
              className="mt-1 h-11 w-full rounded-md border border-slate-300 px-2 text-base focus:border-orange-400 focus:outline-none focus:ring-1 focus:ring-orange-400"
            >
              <option value="sun">日射あり</option>
              <option value="shade">日射なし（屋外の日陰を含む）</option>
            </select>
          </label>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            初期値に戻す
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-amber-300 bg-amber-50 p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Droplet className="h-5 w-5 text-orange-600" aria-hidden="true" />
          作業判断前に確認すること
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-800">
          <li>作業場所でWBGT計を用いて実測し、測定時刻・場所・機器を記録する</li>
          <li>作業強度、衣服、暑熱順化、持病・服薬・当日の体調を個別に確認する</li>
          <li>熱中症のおそれがある者の報告体制と、悪化防止・救急対応手順を周知する</li>
          <li>飲水・塩分は一律量を指示せず、公式指針と産業医等の助言を確認する</li>
        </ul>
      </section>

      <CollapsibleDetail summary="参考推定の内訳・計算式と根拠（作業判断には使用不可）" className="print:hidden">
        {result && <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <ResultStat
            label="湿球温度（近似）"
            value={`${result.wetBulbC.toFixed(1)} °C`}
          />
          <ResultStat
            label="使用した黒球温度"
            value={`${result.globeTempUsedC.toFixed(1)} °C`}
          />
        </dl>}
        <p className="mt-3 font-bold">
          {form.hasSolarLoad
            ? "日射ありのWBGT＝0.7 × 湿球温度 ＋ 0.2 × 黒球温度 ＋ 0.1 × 気温"
            : "日射なしのWBGT＝0.7 × 湿球温度 ＋ 0.3 × 黒球温度"}
        </p>
        <p className="mt-2">
          各温度は°Cで入力し、計算後に小数第1位まで表示します。湿球温度はStullの近似式で求めます。
          低温と低湿度が重なる条件を避けるため、この教材では気温{airTempC.min}°C以上に絞っています。
        </p>
        <p className="mt-2">
          出典（<time dateTime="2026-12-12">2026年12月12日</time>確認）：
          <a className="underline" href="https://www.wbgt.env.go.jp/pdf/sympo/20220707_1.pdf#page=5" target="_blank" rel="noopener noreferrer">環境省掲載資料「WBGTの算出」</a>
          、<a className="underline" href="https://doi.org/10.1175/JAMC-D-11-0143.1" target="_blank" rel="noopener noreferrer">Stull（2011）式（1）・図2</a>
        </p>
        <p className="mt-1">
          本ツールは近似計算の教育用参考値です。自然湿球温度を実測していないため、WBGT実測値の代替にはなりません。
        </p>
      </CollapsibleDetail>
    </div>
  );
}

function NumberField({
  label,
  value,
  step,
  stepBy,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  step: number;
  /** ＋/− ボタン1回あたりの増減幅（省略時は step）。手袋でのタップ調整用。 */
  stepBy?: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  const safeValue = Number.isFinite(value) ? value : 0;
  const bump = (dir: 1 | -1) => {
    const inc = stepBy ?? step;
    // 浮動小数の誤差を抑えるため小数2桁で丸める
    const next = Math.round((safeValue + dir * inc) * 100) / 100;
    onChange(Math.min(max, Math.max(min, next)));
  };
  return (
    <div>
      <label className="flex items-center gap-1 text-xs font-semibold text-slate-700">
        {label}
      </label>
      <div className="mt-1 flex items-stretch gap-1.5">
        <button
          type="button"
          aria-label={`${label}を${stepBy ?? step}減らす`}
          onClick={() => bump(-1)}
          disabled={safeValue <= min}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-slate-300 bg-slate-50 text-2xl font-bold leading-none text-slate-700 active:bg-slate-200 disabled:opacity-40"
        >
          −
        </button>
        <input
          type="number"
          inputMode="decimal"
          step={step}
          min={min}
          max={max}
          aria-label={label}
          value={Number.isFinite(value) ? value : ""}
          onChange={(e) => onChange(e.target.valueAsNumber)}
          className="h-11 w-full min-w-0 rounded-md border border-slate-300 px-2 text-center text-base focus:border-orange-400 focus:outline-none focus:ring-1 focus:ring-orange-400"
        />
        <button
          type="button"
          aria-label={`${label}を${stepBy ?? step}増やす`}
          onClick={() => bump(1)}
          disabled={safeValue >= max}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-slate-300 bg-slate-50 text-2xl font-bold leading-none text-slate-700 active:bg-slate-200 disabled:opacity-40"
        >
          ＋
        </button>
      </div>
    </div>
  );
}

function ResultStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-wide text-slate-500">
        {label}
      </dt>
      <dd className="mt-0.5 font-semibold text-slate-900">{value}</dd>
    </div>
  );
}
