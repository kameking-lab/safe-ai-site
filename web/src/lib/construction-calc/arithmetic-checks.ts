import type { CalcValues } from "./schema";

export const arithmeticChecks: Record<string, {
  formula: string;
  assumption: string;
  example: string;
  input: CalcValues;
  answer: string;
  unit: string;
}> = {
  "concrete-volume": {
    formula: "打設量は直方体の縦 × 横 × 高さ、または直接入力した体積です。発注量＝打設量 × (1＋ロス率% ÷ 100)。発注量を1台の積載量で割り、端数は1台に切り上げます。",
    assumption: "鉄筋や開口部の体積は自動で引きません。控除が必要なら控除後の体積を直接入力してください。",
    example: "100 m³にロス10%を加えると110 m³。1台5 m³なら110 ÷ 5＝22台です。",
    input: { calcMode: "direct", volume: 100, lossRate: 10, truckCapacity: 5 },
    answer: "110", unit: "m³",
  },
  "soil-volume-conversion": {
    formula: "地山の体積にほぐし率Lを掛けるとほぐし土量、締固め率Cを掛けると締固め土量です。逆算ではそれぞれL、Cで割ります。",
    assumption: "台数はほぐし土量 ÷ 1台の積載体積を切り上げます。重量制限は別途、土の密度と車両の最大積載量で確認してください。",
    example: "締固め後90 m³、C＝0.9なら地山は90 ÷ 0.9＝100 m³。L＝1.1ならほぐし土量は110 m³で、1台5 m³なら22台です。",
    input: { soil: "custom", baseState: "compacted", volume: 90, customL: 1.1, customC: 0.9, dumpCapacity: 5 },
    answer: "100", unit: "m³",
  },
  "slope-ratio-convert": {
    formula: "鉛直1に対して水平nのとき、勾配は100 ÷ n（%）、水平からの角度は arctan(1 ÷ n) を度に換算した値です。",
    assumption: "水平距離＝高低差 × n。斜面に沿った長さとは異なります。勾配の安全性は判定しません。",
    example: "高低差3 mで1対1なら水平距離も3 m。直角二等辺三角形なので傾きは45°、勾配は100%です。",
    input: { from: "ratio", ratioN: 1, heightDiffM: 3 },
    answer: "45", unit: "°",
  },
  "rebar-mass": {
    formula: "公称直径d（mm）から円の面積πd² ÷ 4を求め、7.85を掛けて1,000で割ると単位質量（kg/m）です。総質量＝単位質量 × 1本の長さ × 本数。",
    assumption: "密度を7.85 g/cm³とした近似です。規格表の単位質量とは丸めなどで差が出ます。逆算では総質量を1本分の質量で割り、本数を切り上げます。",
    example: "D10（公称直径9.53 mm）は約0.560 kg/m。5 mを4本、計20 m使うと約11.2 kgです。継手や切断ロスは含みません。",
    input: { calcMode: "lengthToMass", barSize: "D10", length: 5, count: 4 },
    answer: "11.2", unit: "kg",
  },
};
