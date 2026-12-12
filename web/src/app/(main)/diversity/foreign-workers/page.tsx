import { WorkedExample } from "../../_components/worked-example";
import type { Metadata } from "next";
import { ScaffoldPage } from "@/components/scaffold-page";
import { ogImageUrl } from "@/lib/og-url";

const TITLE = "外国人労働者 × 労働安全衛生";
const DESCRIPTION =
  "外国人労働者と危険予知活動（KY）を行うときは、職場特有の略語を具体的な動作に置き換えます。口頭の指示と現場の表示が結び付くように、朝礼から作業開始まで同じ目印を使います。";

export const metadata: Metadata = {
  alternates: { canonical: "/diversity/foreign-workers" },
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: `${TITLE}`,
    description: DESCRIPTION,
    images: [{ url: ogImageUrl(TITLE, DESCRIPTION), width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    images: [ogImageUrl(TITLE, DESCRIPTION)],
  },
};

export default function DiversityForeignWorkersPage() {
  return (
    <ScaffoldPage
      backLabel="多様性と安全に戻る"
      backHref="/diversity"
      canonicalPath="/diversity/foreign-workers"
      eyebrow="多様性 / 外国人労働者"
      title={TITLE}
      lead={DESCRIPTION}
      keyPoints={[
        "使いやすい言語や文字を本人に尋ねます。通訳者には設備の写真と現場での呼び名を事前に渡します。",
        "指示を「どこで」「何をする」に分け、地図や実物を指しながら短く伝えます。",
        "指示を受けた人に待機位置を示してもらいます。聞き取れないときの合図を決め、班長も応答を練習します。",
      ]}
      officialRefs={[
        {
          label: "外国人技能実習機構（OTIT） 母国語相談",
          href: "https://www.otit.go.jp/notebook/",
        },
        {
          label: "JITCO 技能実習制度 教材・冊子（多言語）",
          href: "https://www.jitco.or.jp/ja/service/material/",
        },
        {
          label: "厚労省 外国人の雇用ポータル",
          href: "https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/koyou_roudou/koyou/jigyounushi/page09_00002.html",
        },
        {
          label: "連合 外国人労働者相談",
          href: "https://www.jtuc-rengo.or.jp/soudan/tagengo_soudan.html",
        },
      ]}
    >
      <WorkedExample
        title="「下がって」をどう言い換えるか"
        example="車両が来る前に「下がって」と言われても、後ろへ動くのか通路から出るのか迷います。安全な待機場所を決めたうえで「この柵の外で待ちます」と伝え、実際の柵と写真を照合します。"
        question="通訳が交替すると言葉が変わります"
        answer="写真に現場の呼び名、意図する動作、確認した訳語を添えて共有します。訳の意味が割れたときは作業を保留し、言語と作業の両方が分かる人に確認します。"
      />
    </ScaffoldPage>
  );
}
