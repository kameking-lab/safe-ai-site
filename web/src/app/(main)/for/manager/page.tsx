import { WorkedExample } from "../../_components/worked-example";
import type { Metadata } from "next";
import {
  RoleActionPortal,
  type RoleAction,
} from "@/components/role-action-portal";

const TITLE = "安全衛生担当者向け現場運用入口";
const DESCRIPTION =
  "安全衛生担当者が今日の安全、委員会、点検、教育、化学物質、法令確認を正規機能で始めるための入口。";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/for/manager" },
};

const ACTIONS: readonly RoleAction[] = [
  {
    href: "/risk",
    label: "今日の警報・予報・作業リスクを確認",
    description:
      "朝礼の前に現場の地域を選び、警報の発表時刻と日予報の取得時刻を確認します。",
  },
  {
    href: "/site-records",
    priority: "primary",
    label: "現場記録・帳票を作る",
    description:
      "点検、パトロール、教育など、記録したい業務に合う帳票を選びます。",
  },
  {
    href: "/site-records/committee",
    label: "安全衛生委員会の記録",
    description:
      "議題ごとに決まったことと持ち越したことを分けて記録します。",
  },
  {
    href: "/chemical-ra",
    label: "化学物質リスクを判定",
    description:
      "使う物質と作業条件を入力し、対策を変えたときのリスクを比較します。",
  },
  {
    href: "/education-certification/finder",
    label: "資格・教育の確認条件を整理",
    description:
      "設備の仕様や作業者の役割を整理し、確認が必要な条件を洗い出します。",
  },
  {
    href: "/law-search",
    label: "法令・通達の原典を探す",
    description:
      "作業名や設備名から条文を探し、自社に当てはまる条件を原文で確認します。",
  },
];

export default function ForManagerPage() {
  return (
    <RoleActionPortal
      roleLabel="安全衛生担当者・総務・人事向け"
      heading="今日の確認と記録から、安全衛生運用を始める。"
      introduction="点検で見つけた問題を委員会に報告するときは、場所と状況を記録し、会議で決めた担当者・期限・次の確認日を残しましょう。"
      actions={ACTIONS}
    >
      <WorkedExample
        title="巡視で見つけた通路の障害を追跡する"
        example="「整理整頓を徹底」とだけ記録すると、次の班には点検場所が伝わりません。「出荷口の台車が歩行帯にはみ出す。出荷担当が置場を移し、交替時に班長が通行状況を確認」と残します。再発したら委員会で置場の広さや出荷時刻の重なりを検討します。"
        question="片付け後の写真だけで完了にできる？"
        answer="写真を撮った時刻と混雑する時刻が違う場合は、出荷のピークにもう一度巡視します。台車が戻っていたら、未解決の理由と次に確認する人を記録します。"
      />
    </RoleActionPortal>
  );
}
