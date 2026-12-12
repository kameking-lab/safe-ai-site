import { WorkedExample } from "../../_components/worked-example";
import type { Metadata } from "next";
import {
  RoleActionPortal,
  type RoleAction,
} from "@/components/role-action-portal";

const TITLE = "職長・現場代理人向け安全行動入口";
const DESCRIPTION =
  "職長・現場代理人が、今日の気象確認、KY、安全工程打合せ書、事故検索、資格確認を現場条件付きで始める入口。";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/for/construction" },
};

const ACTIONS: readonly RoleAction[] = [
  {
    href: "/risk?work=construction",
    label: "今日の安全を確認",
    description:
      "現場の地域を選び、「データのもとと取得時刻」で警報の発表時刻と日予報の取得時刻を確認します。",
    priority: "primary",
  },
  {
    href: "/ky/paper?industry=construction",
    label: "作業条件からKYを作る",
    description:
      "場所・重機・他の班の動きを挙げ、危険予知（KY）用紙に対策を記録します。",
  },
  {
    href: "/safety-diary?industry=construction",
    label: "安全工程打合せ書を作る",
    description:
      "協力会社ごとに作業の時間帯と場所を書き出し、作業が重なる箇所を確認します。",
  },
  {
    href: "/fatal-accidents",
    label: "重大災害情報を確認",
    description:
      "似た作業で起きた事故を探し、使う機械や周囲の状況を比べます。",
  },
  {
    href: "/education-certification/finder?industry=construction",
    label: "資格・教育の必要条件を整理",
    description:
      "作業の高さや機械の能力、担当する役割を手元に用意して調べます。",
  },
  {
    href: "/signage?industry=construction",
    label: "現場の掲示画面を開く",
    description:
      "モニターに表示する情報と、最終更新時刻を確認します。",
  },
];

export default function ForConstructionPage() {
  return (
    <RoleActionPortal
      roleLabel="職長・現場代理人・元請安全担当向け"
      heading="今日の条件を確認し、KYと工程打合せへ。"
      introduction="資材の搬入と別の班の作業が重なる日は、車両の通り道と作業場所を図に書き込み、誰がいつ誘導するかを打合せで決めましょう。"
      actions={ACTIONS}
    >
      <WorkedExample
        title="朝礼の進め方｜搬入経路が変わる日"
        example="雨で資材置場が使えず、搬入車が仮設通路を横切る場面を想定します。朝礼で配置図を広げ、運転者と歩行者が互いに見えない位置を指してもらいます。KY用紙に通行を止める場所と合図の担当者を記し、現地で確認した結果を日報に残します。"
        question="朝礼後に別の協力会社が入ったら？"
        answer="合流前に作業を調整し、変更した経路と待機場所を現地で案内します。新しく入る人に経路を指し示してもらい、認識の違いを解消してから搬入を再開します。"
      />
    </RoleActionPortal>
  );
}
