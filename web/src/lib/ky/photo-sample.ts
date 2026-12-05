import type { PhotoHazard } from "./photo-ky";
/** 見本の写真（このサイトのために作った足場の絵。顔はぼかし済み）に合わせた候補。AIの答えではない。 */
export const sampleWork = "足場の上での外壁の作業";
export const sampleHazards: PhotoHazard[] = [
  {
    hazard: "手すりのない床端から墜落する",
    measure: "床端に手すりと中桟を先に付ける",
    likelihood: 3,
    severity: 3,
    residualLikelihood: 1,
    residualSeverity: 3,
  },
  {
    hazard: "親綱に掛けずに移動して墜落する",
    measure: "親綱に掛けてから足場を移動する",
    likelihood: 3,
    severity: 3,
    residualLikelihood: 1,
    residualSeverity: 3,
  },
  {
    hazard: "ずれた足場板の隙間から墜落する",
    measure: "足場板を敷き直して固定する",
    likelihood: 2,
    severity: 3,
    residualLikelihood: 1,
    residualSeverity: 3,
  },
  {
    hazard: "床端の工具が落ちて下の人に当たる",
    measure: "工具を床端から離し幅木を付ける",
    likelihood: 2,
    severity: 2,
    residualLikelihood: 1,
    residualSeverity: 2,
  },
  {
    hazard: "足場の下に人が入り落下物に当たる",
    measure: "立入禁止の柵と見張りを置く",
    likelihood: 2,
    severity: 2,
    residualLikelihood: 1,
    residualSeverity: 2,
  },
  {
    hazard: "床の資材につまずいて転倒する",
    measure: "資材を片付けて通路を空ける",
    likelihood: 2,
    severity: 2,
    residualLikelihood: 1,
    residualSeverity: 1,
  },
];
/** 見本の「現場で確かめること」（写真に写っていない所）。 */
export const sampleChecks = ["足場の近くの電線との距離"];
/** Names offered in the sample, which never reads or stores real names. */
export const sampleNames = ["見本 太郎", "見本 花子"];
