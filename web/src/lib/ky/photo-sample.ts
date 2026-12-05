import type { PhotoHazard } from "./photo-ky";
export const sampleWork = "倉庫での荷物の搬送";
export const sampleHazards: PhotoHazard[] = [
  {
    hazard: "通路の荷物につまずいて転倒する",
    measure: "通路の荷物を所定の棚へ戻す",
    likelihood: 3,
    severity: 3,
    residualLikelihood: 1,
    residualSeverity: 2,
  },
  {
    hazard: "台車と接触して足を負傷する",
    measure: "歩行帯と台車の通路を分ける",
    likelihood: 2,
    severity: 3,
    residualLikelihood: 1,
    residualSeverity: 2,
  },
  {
    hazard: "積み荷が崩れて下敷きになる",
    measure: "荷を低く積み重い物を下に置く",
    likelihood: 2,
    severity: 3,
    residualLikelihood: 1,
    residualSeverity: 3,
  },
  {
    hazard: "荷物で前が見えず人にぶつかる",
    measure: "前方が見える高さで運ぶ",
    likelihood: 2,
    severity: 2,
    residualLikelihood: 1,
    residualSeverity: 2,
  },
  {
    hazard: "荷を置く際に手を挟んで負傷する",
    measure: "持ち手を使い指を荷の下から離す",
    likelihood: 2,
    severity: 2,
    residualLikelihood: 1,
    residualSeverity: 1,
  },
  {
    hazard: "重い荷を持ち上げて腰を痛める",
    measure: "重量を確かめ台車に載せて運ぶ",
    likelihood: 2,
    severity: 2,
    residualLikelihood: 1,
    residualSeverity: 2,
  },
];
/** Names offered in the sample, which never reads or stores real names. */
export const sampleNames = ["見本 太郎", "見本 花子"];
