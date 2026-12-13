/**
 * 作業環境測定法（作環測法）現場ことば版 — コーパス収載7条の全条言い換え。
 *
 * 執筆手順は docs/plain-language-prompts/README.md。
 * 原文: web/src/data/laws/sagyokankyo-sokuteiho.ts（egovLawId 350AC0000000028）
 * sourceTextHash: node scripts/plain-source-digest.mjs src/data/laws/sagyokankyo-sokuteiho.ts
 * 照合: web/src/data/plain/plain-fidelity.test.ts（fidelity 全緑を CI が強制）
 */

import type { PlainArticle } from "./types";

const LAW_ID = "350AC0000000028";
const META = {
  egovLawId: LAW_ID,
  sourceRevisionId: "令和7年改正（令和8年4月1日施行）",
  generatedAt: "2026-07-12",
  model: "claude-sonnet-5",
  checkStatus: "verified",
} as const;

export const plainSagyokankyoSokuteiho: PlainArticle[] = [
  {
    ...META,
    articleNum: "第1条", // 目的
    plainText:
      "この法律は、労働安全衛生法とあわせて、作業環境の測定に関する作業環境測定士の資格や作業環境測定機関などについて必要な事項を定め、適正な作業環境を確保することを目的としています。これにより、職場における労働者の健康保持に役立てます。",
    sourceTextHash: "419a19f3a2b56e5d",
  },
  {
    ...META,
    articleNum: "第2条", // 定義
    plainText:
      "事業者は労働安全衛生法第2条第3号に規定する事業者、作業環境測定は労働安全衛生法第2条第4号に規定する作業環境測定です。指定作業場は労働安全衛生法第65条第1項の作業場のうち政令で定める作業場です。作業環境測定士は第一種作業環境測定士と第二種作業環境測定士の総称で、いずれも厚生労働大臣の登録を受けて指定作業場の作業環境測定業務や、その名称を用いた事業場での作業環境測定業務を行う人です。第二種は厚生労働省令で定める機器による分析業務を除きます。作業環境測定機関は、厚生労働大臣か都道府県労働局長の登録を受け、他人の求めに応じて事業場の作業環境測定を業として行う者です。",
    sourceTextHash: "ab863050712f9522",
  },
  {
    egovLawId: "350AC0000000028",
    articleNum: "第3条",
    plainText: "事業者は、労働安全衛生法第65条第1項または第65条の3第1項から第3項までに基づいて指定作業場の作業環境測定を行うとき、省令に従い自ら雇う作業環境測定士に実施させなければなりません。それができないときは、事業者は省令に従って作業環境測定機関に委託しなければなりません。ただし、国や地方公共団体の機関などで厚生労働大臣が指定する機関に委託する場合は例外です。",
    fieldCheck: "自社の測定士に実施させられない場合、委託先はどの区分に該当しますか？",
    sourceTextHash: "e2fae5a1582af32f",
    sourceRevisionId: "20261001_507AC0000000033",
    generatedAt: "2026-12-13",
    model: "GPT-6",
    checkStatus: "verified",
  },
  {
    ...META,
    articleNum: "第5条", // 作業環境測定士の資格
    plainText:
      "作業環境測定士試験に合格し、厚生労働大臣か都道府県労働局長の登録を受けた人が行う講習を修了した人、またはこれと同等以上の能力があると認められ厚生労働省令で定める人は、作業環境測定士になる資格があります。",
    sourceTextHash: "fca61a34e436363e",
  },
  {
    ...META,
    articleNum: "第7条", // 登録
    plainText:
      "作業環境測定士になる資格がある人が作業環境測定士になるには、厚生労働省令で定めるところにより、作業環境測定士名簿に、登録年月日・登録番号、氏名・生年月日、作業環境測定士の種別、その他厚生労働省令で定める事項の登録を受ける必要があります。",
    sourceTextHash: "3adbba34cd6e7bea",
  },
  {
    ...META,
    articleNum: "第33条", // 作業環境測定機関
    plainText:
      "作業環境測定機関になろうとする人は、厚生労働省令で定めるところにより、作業環境測定機関名簿に、登録年月日・登録番号、氏名または名称・住所（法人は代表者の氏名も）、その他厚生労働省令で定める事項の登録を受ける必要があります。厚生労働大臣または都道府県労働局長は、作業環境測定機関の登録申請が厚生労働省令で定める基準に適合していると認めるときでなければ、登録をしてはいけません。",
    sourceTextHash: "91726e625b4979a4",
  },
  {
    ...META,
    articleNum: "第42条", // 報告等
    plainText:
      "厚生労働大臣、都道府県労働局長、労働基準監督署長、または労働基準監督官は、この法律を施行するために必要があると認めるとき、厚生労働省令で定めるところにより、事業者に必要な事項の報告をさせたり、出頭を命じたりすることができます。厚生労働大臣、都道府県労働局長、または労働基準監督署長は、同じ場合に、作業環境測定機関や指定試験機関、登録講習機関、指定登録機関、作業環境測定士に対しても、必要な事項の報告をさせることができます。",
    sourceTextHash: "e3c9b2bcb5d31076",
  },
];
