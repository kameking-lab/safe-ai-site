import type { HazardTypeSlug } from "@/lib/accidents/type-normalization";

// 安衛則の取得日・URL・ハッシュは source-registry、死亡個票の出典は
// fatalRecordSource（verified-sources.json）で解決する。個票本文は複製しない。
export const FATAL_ACCIDENT_LAW_SOURCE = "egov-ansoku-fatal-accidents";
export const FATAL_ACCIDENT_LAW_REVISION = "20261001_508M60000100116";

export type ArticleFatalAccident = {
  hazard: HazardTypeSlug;
  scene: string;
  comparisonNote?: string;
  articleNum: string;
  paragraph: number;
  item?: string;
  quote: string;
  recordId: string;
  recordQuote: string;
};

// 同じ事故の型でも、原文で確認する作業・場所が違う場合は別の行にする。
// scene は比較する範囲。事例での義務の有無や違反の認定は行わない。
export const articleFatalAccidentMap: readonly ArticleFatalAccident[] = [
  {
    hazard: "fall",
    scene: "梁の上での建て方と作業床",
    comparisonNote: "作業床の端と開口部等は、この項の対象から除かれています。",
    articleNum: "第518条",
    paragraph: 1,
    quote:
      "高さが二メートル以上の箇所（作業床の端、開口部等を除く。）で作業を行なう場合において墜落により労働者に危険を及ぼすおそれのあるときは、足場を組み立てる等の方法により作業床を設けなければならない。",
    recordId: "2022-D-000247",
    recordQuote:
      "梁の上（基礎部分からの高さ３．１８メートル）で建て方の作業を行っていたところ、バランスを崩し、基礎部分のコンクリート上に墜落した",
  },
  {
    hazard: "fall",
    scene: "作業床の端からの墜落",
    articleNum: "第519条",
    paragraph: 1,
    quote:
      "高さが二メートル以上の作業床の端、開口部等で墜落により労働者に危険を及ぼすおそれのある箇所には、囲い、手すり、覆い等",
    recordId: "2023-D-000082",
    recordQuote: "高さ約２６メートルの作業床の端から墜落し死亡したもの。",
  },
  {
    hazard: "fall",
    scene: "スレート屋根での踏み抜きの可能性",
    articleNum: "第524条",
    paragraph: 1,
    quote:
      "スレート、木毛板等の材料でふかれた屋根の上で作業を行なう場合において、踏み抜きにより労働者に危険を及ぼすおそれのあるとき",
    recordId: "2023-D-000110",
    recordQuote: "屋根に乗り移り踏み抜いたと推測。",
  },
  {
    hazard: "caught-in",
    scene: "ベルトコンベアのプーリーへの巻き込まれ",
    articleNum: "第101条",
    paragraph: 1,
    quote:
      "機械の原動機、回転軸、歯車、プーリー、ベルト等の労働者に危険を及ぼすおそれのある部分には、覆い、囲い、スリーブ、踏切橋等",
    recordId: "2021-D-000125",
    recordQuote:
      "被災者がベルトコンベアのプーリー（回転軸）に右腕を巻き込まれて意識がなくなった状態で発見された。",
  },
  {
    hazard: "caught-in",
    scene: "加工室内の清掃と機械の運転停止",
    comparisonNote: "この項には運転中の作業が必要な場合のただし書があります。",
    articleNum: "第107条",
    paragraph: 1,
    quote:
      "機械（刃部を除く。）の掃除、給油、検査、修理又は調整の作業を行う場合において、労働者に危険を及ぼすおそれのあるときは、機械の運転を停止しなければならない。",
    recordId: "2023-D-000542",
    recordQuote: "誤操作で加工テーブルがスライドし、加工室内壁との間にはさまれ",
  },
  {
    hazard: "struck-by",
    scene: "ドラグショベルの旋回範囲への立入り",
    articleNum: "第158条",
    paragraph: 1,
    quote: "運転中の車両系建設機械に接触することにより危険が生ずるおそれのある箇所",
    recordId: "2023-D-000611",
    recordQuote:
      "作業半径内に立ち入っていた被災者にドラグショベルのオペレーターが気付かず、左旋回させたところ被災者に激突し",
  },
  {
    hazard: "struck-by",
    scene: "荷受け中のフォークリフトとの接触",
    articleNum: "第151条の7",
    paragraph: 1,
    quote: "運転中の車両系荷役運搬機械等又はその荷に接触することにより危険が生ずるおそれのある箇所",
    recordId: "2023-D-000207",
    recordQuote:
      "次の搬入トラックの荷受けのために方向転換しようと、同僚がフォークリフトを後退させた際にひかれた。",
  },
  {
    hazard: "flying-falling-object",
    scene: "つり上げ作業中のコイルの落下",
    articleNum: "第537条",
    paragraph: 1,
    quote:
      "作業のため物体が落下することにより、労働者に危険を及ぼすおそれのあるときは、防網の設備を設け、立入区域を設定する等",
    recordId: "2023-D-000041",
    recordQuote: "片吊り状態となり、コイルがトイレ方向に落下し、トイレの壁を突き破り",
  },
  {
    hazard: "flying-falling-object",
    scene: "解体作業中の部品の飛来",
    articleNum: "第538条",
    paragraph: 1,
    quote:
      "作業のため物体が飛来することにより労働者に危険を及ぼすおそれのあるときは、飛来防止の設備を設け、労働者に保護具を使用させる等",
    recordId: "2022-D-000341",
    recordQuote:
      "シリンダーを固定していたネジ２本が破断し、シリンダーが飛んで、被災者の左顎下部に激突したもの。",
  },
  {
    hazard: "collapse",
    scene: "下水道工事で掘削した側面の崩壊",
    articleNum: "第361条",
    paragraph: 1,
    quote: "明り掘削の作業を行う場合において、地山の崩壊又は土石の落下により危険を及ぼすおそれのあるとき",
    recordId: "2023-D-000087",
    recordQuote: "側面の土砂等が崩壊して被災者の頭部を直撃した。",
  },
  {
    hazard: "electric-shock",
    scene: "通電中の電線の取扱いと低圧活線作業",
    articleNum: "第346条",
    paragraph: 1,
    quote:
      "低圧の充電電路の点検、修理等当該充電電路を取り扱う作業を行なう場合において、当該作業に従事する労働者について感電の危険が生ずるおそれのあるとき",
    recordId: "2023-D-000321",
    recordQuote:
      "三相２００Ｖの電線を電力計に接続するため、通電している当該電線をケーブルカッターで切断しようとしたところ、感電し",
  },
  {
    hazard: "traffic-road",
    scene: "貨物自動車の運転位置を離れた後の逸走",
    comparisonNote: "ここで比べるのは降車後に車両が動き出した場面です。走行中の衝突は比較の対象外です。",
    articleNum: "第151条の11",
    paragraph: 1,
    item: "二",
    quote:
      "停止の状態を保持するためのブレーキを確実にかける等の車両系荷役運搬機械等の逸走を防止する措置を講ずること。",
    recordId: "2023-D-000018",
    recordQuote: "道路にダンプトラックを停車させて降車したところ、無人のダンプトラックが動き出し",
  },
  {
    hazard: "harmful-substance",
    scene: "地下ピットでの発動発電機の排気ガスと換気",
    articleNum: "第578条",
    paragraph: 1,
    quote:
      "自然換気が不十分なところにおいては、内燃機関を有する機械を使用してはならない。ただし、当該内燃機関の排気ガスによる健康障害を防止するため当該場所を換気するときは、この限りでない。",
    recordId: "2023-D-000614",
    recordQuote:
      "発動発電機（排気量２００ｃｃ）を地下ピット内で使用していたところ、排気ガス中の一酸化炭素によるＣＯ中毒",
  },
  {
    hazard: "hot-cold-contact",
    scene: "熱中症の疑いに気付いたときの報告体制",
    comparisonNote:
      "事例には体調の変化に気付いた場面が記載されています。報告体制の有無はこの記録だけでは分かりません。",
    articleNum: "第612条の2",
    paragraph: 1,
    quote:
      "熱中症が生じた疑いがあることを当該作業に従事する他の作業従事者が発見した場合にその旨の報告をさせる体制を整備し",
    recordId: "2023-D-000356",
    recordQuote: "被災者が具合が悪そうにしていたため、事業主は休憩に入るよう指示した。",
  },
  {
    hazard: "cut-abrasion",
    scene: "木材加工用丸のこ盤の歯との接触",
    articleNum: "第123条",
    paragraph: 1,
    quote:
      "木材加工用丸のこ盤（製材用丸のこ盤及び自動送り装置を有する丸のこ盤を除く。）には、歯の接触予防装置を設けなければならない。",
    recordId: "2022-D-000677",
    recordQuote: "使っていた携帯用丸のこ盤で自身の右太ももを切って倒れ",
  },
  {
    hazard: "trip",
    scene: "融雪剤をまく作業中のすべり",
    articleNum: "第544条",
    paragraph: 1,
    quote:
      "作業場の床面については、つまづき、すべり等の危険のないものとし、かつ、これを安全な状態に保持しなければならない。",
    recordId: "2023-D-000711",
    recordQuote: "融雪剤をまいている最中、足を滑らせ転倒した後",
  },
  {
    hazard: "bump",
    scene: "無人のフォークリフトのフォークの位置",
    articleNum: "第151条の11",
    paragraph: 1,
    item: "一",
    quote: "フォーク、ショベル等の荷役装置（テールゲートリフターを除く。）を最低降下位置に置くこと。",
    recordId: "2022-D-000157",
    recordQuote:
      "別のフォークリフトのフォークが上げられたまま無人で停車しており、当該フォークに後ろ向きに激突し",
  },
  {
    hazard: "drowning",
    scene: "排水槽の点検口からの転落",
    comparisonNote:
      "条文で確認するのは開口部の墜落防止です。事例には槽の深さが記載されていますが、開口部から水面までの高さは明記されていません。",
    articleNum: "第519条",
    paragraph: 1,
    quote:
      "高さが二メートル以上の作業床の端、開口部等で墜落により労働者に危険を及ぼすおそれのある箇所には、囲い、手すり、覆い等",
    recordId: "2022-D-000721",
    recordQuote: "槽の上部に設けられた点検口から、深さ約５メートルの槽の内部に転落し",
  },
  {
    hazard: "fire",
    scene: "ガソリンの可燃性ガスと火災",
    articleNum: "第261条",
    paragraph: 1,
    quote: "引火性の物の蒸気、可燃性ガス又は可燃性の粉じんが存在して爆発又は火災が生ずるおそれのある場所",
    recordId: "2019-D-000419",
    recordQuote: "ガソリンの可燃性ガスが一気に大気中に放出したため、静電気が発生し発火",
  },
  {
    hazard: "explosion",
    scene: "使用済みドラム缶の溶断と爆発",
    articleNum: "第285条",
    paragraph: 1,
    quote:
      "危険物を除去する等爆発又は火災の防止のための措置を講じた後でなければ、溶接、溶断その他火気を使用する作業又は火花を発するおそれのある作業をさせてはならない。",
    recordId: "2020-D-000273",
    recordQuote:
      "ガス溶断を行おうとしたところ、密閉された缶内に充満していた可燃性気体に引火し、当該ドラム缶が爆発し",
  },
  {
    hazard: "rupture",
    scene: "タイヤの組立て時の空気充てん",
    comparisonNote:
      "条文には空気圧縮機を用いる条件があります。事例には充填に使った機器は明記されていません。",
    articleNum: "第328条の2",
    paragraph: 1,
    quote:
      "空気圧縮機を用いてタイヤに空気を充てんする作業を行うときは、タイヤの破裂等による危険を防止するため",
    recordId: "2020-D-000565",
    recordQuote: "タイヤの上に乗って空気を充填中の被災者がホイールリングと共に天井まで吹き飛ばされた。",
  },
  {
    hazard: "traffic-other",
    scene: "軌道の保線作業中の列車との接触",
    articleNum: "第554条",
    paragraph: 1,
    quote:
      "労働者と当該軌道を運行する車両とが接触する危険を防止するため、監視装置を設置し又は監視人を配置しなければならない。",
    recordId: "2023-D-000536",
    recordQuote: "軌道の保線作業（バラストの補充）中に、普通列車にはねられた。",
  },
];

export function articleFatalAccidentStats(rows: readonly ArticleFatalAccident[]) {
  return {
    types: new Set(rows.map((row) => row.hazard)).size,
    articles: new Set(rows.map((row) => row.articleNum)).size,
    records: new Set(rows.map((row) => row.recordId)).size,
  };
}
