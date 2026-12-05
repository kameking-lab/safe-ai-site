import { RISK_LEVEL_LABEL } from "@/lib/create-simple/labels";
import type { CsAssessmentInput, CsAssessmentResult, CsRiskLevel } from "@/lib/create-simple/types";

const ORDER: CsRiskLevel[] = ["I", "II", "II-A", "II-B", "III", "IV"];
const worse = (a: CsRiskLevel, b: CsRiskLevel | null) => (b && ORDER.indexOf(b) > ORDER.indexOf(a) ? b : a);

/**
 * 化学物質RAの判定を、KY用紙の「危険」の下書きにする。
 * 物質名・含有率・判定レベルをそのまま書き、レベル1（些細）は入れない。判定にAIは使わない。
 */
export function chemicalRaHazardDrafts(
  input: CsAssessmentInput,
  result: CsAssessmentResult,
): Array<{ id: string; title: string }> {
  const first = input.components[0];
  const res = result.components[0];
  if (!first || !res) return [];
  const name = `${res.name}（${first.contentPercent}%）`;
  const drafts: Array<{ id: string; title: string }> = [];
  if (res.inhalation.status === "ok") {
    const level = worse(res.inhalation.level8h, res.inhalation.levelShort);
    if (level !== "I") drafts.push({ id: "cra-inhalation", title: `${name}の蒸気を吸う（吸入 ${RISK_LEVEL_LABEL[level]}）` });
  }
  if (res.dermal.status === "ok" && res.dermal.level !== "I") {
    drafts.push({ id: "cra-dermal", title: `${name}が皮膚に付く（経皮吸収 ${RISK_LEVEL_LABEL[res.dermal.level]}）` });
  }
  if (res.physical.status === "ok" && res.physical.level !== "I") {
    drafts.push({ id: "cra-physical", title: `${name}に火が付く・爆発する（危険性 ${RISK_LEVEL_LABEL[res.physical.level]}）` });
  }
  return drafts;
}
