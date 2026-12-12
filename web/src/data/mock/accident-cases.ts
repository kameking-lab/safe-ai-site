import type { AccidentCase, AccidentProvenance } from "@/lib/types/domain";
import { isAccidentEligibleForOperationalEvidence } from "@/lib/accident-source";

// 個票と照合し、公開を許可した事例だけをここへ移す。未照合の候補データは読み込まない。
const reviewedCases: AccidentCase[] = [
  // 2026-12-12 確認 https://anzeninfo.mhlw.go.jp/jirei/sai_100620.html
  // 同日確認 年少者労働基準規則第8条第25号 https://www.mhlw.go.jp/web/t_doc?dataId=73029000&dataType=0&pageNo=1
  {
    id: "mhlw-100620",
    title: "休憩時間に吊り足場を移動中、川に墜落",
    occurredOn: "個票に記載なし",
    type: "墜落",
    workCategory: "建設業",
    severity: "死亡",
    summary:
      "橋梁塗装工事用の吊り足場を解体中、防網を撤去した足場上で休憩していた作業者が川へ墜落し、溺死した。厚生労働省『職場のあんぜんサイト』No.100620 の発生状況・原因・対策と照合済み。",
    mainCauses: [
      "墜落危険箇所に親綱等を設けず、安全帯を使用させていなかった",
      "経験のない18歳未満の作業者を足場解体作業に従事させた",
      "作業計画、統括安全管理、作業主任者による監視が不十分だった",
    ],
    preventionPoints: [
      "作業時と移動時に使用できる親綱等を設け、墜落制止用器具を確実に使用する",
      "18歳未満の者を足場の組立て・解体・変更の作業に従事させない（地上または床上で行う補助作業を除く）",
      "作業計画と連絡調整を行い、作業主任者が配置・保護具使用を監視する",
    ],
    industry_detail: "橋梁建設工事業",
    source: {
      site: "職場のあんぜんサイト",
      caseId: "100620",
      url: "https://anzeninfo.mhlw.go.jp/anzen_pg/SAI_DET.aspx?joho_no=100620",
    },
    provenance: "mhlw",
  },
];

const records = reviewedCases.filter(isAccidentEligibleForOperationalEvidence);

/** 事例検索・分析・CSVで同じ公開範囲を使う。 */
export function getAccidentCasesDataset(): AccidentCase[] {
  return records;
}

/** provenance ごとの件数集計（UI ディスクレーマー用） */
export function getAccidentProvenanceCounts(): Record<AccidentProvenance, number> {
  const counts: Record<AccidentProvenance, number> = { mhlw: 0, curated: 0, synthetic: 0, preliminary: 0 };
  for (const c of getAccidentCasesDataset()) {
    counts[c.provenance ?? "curated"] += 1;
  }
  return counts;
}

/** @deprecated getAccidentCasesDataset を推奨 */
export const accidentCasesMock = getAccidentCasesDataset();
