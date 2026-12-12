import { WorkedExample } from "../../_components/worked-example";
import type { Metadata } from "next";
import {
  RoleActionPortal,
  type RoleAction,
} from "@/components/role-action-portal";

const TITLE = "専門家向け安全衛生リサーチ入口";
const DESCRIPTION =
  "法令・通達・事故・化学物質を出典区分付きで確認し、公式一次資料へ到達するための専門家向け入口。";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/for/consultant" },
};

const ACTIONS: readonly RoleAction[] = [
  {
    href: "/law-search",
    label: "法令・条文を検索",
    description:
      "法令名や条番号で候補を絞り、対象の設備と適用時点を原文で確認します。",
    priority: "primary",
  },
  {
    href: "/circulars",
    label: "通達・告示を探す",
    description:
      "件名や文書番号から探し、発出元と発出日を確認します。",
  },
  {
    href: "/law-search?q=安全配慮義務",
    label: "安全配慮義務の一次資料を探す",
    description:
      "リンク先のフリーワード検索欄に「安全配慮義務」と入力し、該当する条文を原文で確認します。",
  },
  {
    href: "/fatal-accidents",
    label: "出典区分付き重大災害情報",
    description:
      "死亡災害の発生状況を調べ、資料に引用する前に出典と公表内容を確認します。",
  },
  {
    href: "/chemical-database",
    label: "化学物質・SDSの下調べ",
    description:
      "物質名やCAS番号で検索し、製品の安全データシート（SDS）と照合します。",
  },
  {
    href: "/services/automation",
    label: "顧問先業務の自動化相談",
    description:
      "相談本文には顧問先の会社名や第三者の個人情報を書かず、集計や帳票作成の手順を記入します。送信にはご自身の名前とメールアドレスが必要です。",
  },
];

export default function ForConsultantPage() {
  return (
    <RoleActionPortal
      roleLabel="労働安全衛生の専門家・支援者向け"
      heading="原典へ戻れる下調べを、短い導線で。"
      introduction="顧問先から設備の相談を受けたら、型式・用途・作業条件を聞き取り、回答に使う条文と通達の文書番号、確認日を控えましょう。"
      actions={ACTIONS}
    >
      <WorkedExample
        title="顧問先への回答例｜設備を入れ替えたとき"
        example="「以前と同じ教育で足りますか」と聞かれたら、新旧の設備仕様、担当者の操作範囲、変更する作業手順を並べます。法令検索で対象業務を探し、通達の対象と発出時点を確認します。回答は「通常運転は資料あり。清掃時の操作は手順書の受領後に確認」のように分けます。"
        question="別の顧問先で使った回答を流用できる？"
        answer="確認項目は再利用できます。結論を転記する前に、今回の作業条件と根拠資料の改正状況を照合し、回答日と参照箇所を残します。他社の名称や図面は引き継ぎません。"
      />
    </RoleActionPortal>
  );
}
