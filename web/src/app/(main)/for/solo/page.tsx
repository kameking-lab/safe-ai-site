import { WorkedExample } from "../../_components/worked-example";
import type { Metadata } from "next";
import {
  RoleActionPortal,
  type RoleAction,
} from "@/components/role-action-portal";

const TITLE = "一人親方向け安全確認入口";
const DESCRIPTION =
  "一人親方が位置情報を必須にせず、今日の気象、ひとりKY、資格、事故、化学物質を確認する入口。";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/for/solo" },
};

const ACTIONS: readonly RoleAction[] = [
  {
    href: "/risk",
    label: "地域を選んで今日の安全を確認",
    description:
      "警報の発表時刻と日予報の取得時刻を確認します。情報を取得できないときは気象庁の発表を確認してください。",
  },
  {
    href: "/ky/paper",
    priority: "primary",
    label: "一人KYを記録",
    description:
      "危険予知（KY）用紙の「危険と対策」に、作業場所で気づいた危険と、それを防ぐための行動を記録します。",
  },
  {
    href: "/education-certification/finder",
    label: "資格・教育の条件を確認",
    description:
      "使う機械や作業内容を選びます。該当する結果がない場合も、資格が不要とは限りません。",
  },
  {
    href: "/fatal-accidents",
    label: "重大災害情報を確認",
    description:
      "同じ道具や設備を使った死亡災害を探し、自分の作業手順と比べます。",
  },
  {
    href: "/chemical-ra",
    label: "化学物質のリスクを判定",
    description:
      "製品の安全データシート（SDS）で物質名を確認し、使い方に合う対策を検討します。",
  },
  {
    href: "/services/automation",
    label: "帳票・集計の相談",
    description:
      "繰り返し記入する帳票を例に、どの作業を省けるか相談できます。",
  },
];

export default function ForSoloPage() {
  return (
    <RoleActionPortal
      roleLabel="一人親方・小規模事業者向け"
      heading="片手で、今日の確認と一人KYを始める。"
      introduction="作業前に、道具や資材を運ぶ通路を見てみましょう。雨で濡れて滑りやすい場所や、足元に置かれた物はありませんか？"
      actions={ACTIONS}
    >
      <WorkedExample
        title="一人KYの記入例｜帰りの連絡が届かないとき"
        example="山間の現場で下見をするなら、出発前に連絡相手と予定経路を決めます。用紙には「資材置場を出る前に事務所へ電話。帰着連絡がなければ担当者が現場責任者へ連絡」と書き、相手にも同じ内容を渡します。"
        question="現地で電話が通じなかったら？"
        answer="予定していた連絡が取れないまま奥へ進まず、通信できる場所に戻ります。連絡手段や同行者を確保できるか責任者と相談し、単独で進めてよい作業かも確認し直します。"
      />
    </RoleActionPortal>
  );
}
