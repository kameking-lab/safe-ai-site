import type { HazardTypeSlug } from "@/lib/accidents/type-normalization";

// 取得した法令API応答のURL・日付・ハッシュは出典台帳に記録。
// 版が変わっても、ただし書や他の項を含めて本文が一致する条だけを掲載する。
export const FATAL_ACCIDENT_LAW_SOURCE = "egov-ansoku-fatal-accidents";
export const PROVISION_HASHES: Readonly<Record<string, string>> = {
  "第101条": "6eb1c1a4e57c2fb059fb550f630b3d805ae36c80a2ec130d6209d784e4a9e5f1",
  "第107条": "974c26b7cc8cba556efbed0ce8705f8111c3b1c3e3b4265a98e90b0d1b9bc8f0",
  "第123条": "26e439593a1ab04b7f237874be4a0cb5fca6f3bab384386e9de770a96bd3551f",
  "第151条の7": "0a801e11b2534790ed9dec82a0a43a84bf9e0ffa81be0a84504ce40103088028",
  "第151条の11": "d2780c3cf53fccf91859eece8c76cca809d70a145b07766f607fa462cdf7c6e5",
  "第158条": "b64fe8e52452dc67292ffb901af2777e5dedc89524620a2e01e1ba391419e3e1",
  "第261条": "02dfd36dab19970719187709a14403c67519f35f4c44f251cddc22681e3b83db",
  "第285条": "8cb69dae4135f72674cd276bb2d6041e1d69247b13d760e7e799640cb29ad990",
  "第328条の2": "6d8a4d1cea504f1c410ad5facd5a9e5d0360dee1a40589e08b525a9d74b5e96b",
  "第346条": "abb380035f15f7f37aaae54fddf20f13e861e122c0535333ee8e77a4803100b1",
  "第361条": "03d012c84cb106052fe615760c46e475fb82e1b64e7cfed9adbac1991e9f2cc8",
  "第518条": "3c2d96149b7b3d198986f06cf7af7d5b76d0aa2026316bac3b483b876bfbda84",
  "第519条": "1de23efd356964f7c26331f6bfb351eb5609221ca9360ca5b57bf7a694ed67ab",
  "第524条": "9b58035e315f9fb8b92d1e8520c9382a6c879bb884efea83ebaf21ec8676cb92",
  "第537条": "9f0cdea241fe9a7ffbaa46b508939cd92fa28282ec5237745890140f097a4d63",
  "第538条": "9d071028be02f7b76e38ba9be319eb380ed5a11cadd31ae386b5ce4bff3fcc18",
  "第544条": "6bd25374bd384ba77d9fc72508939c3117706f748732a670bc3536bd944b8d58",
  "第554条": "3902267c7e63b3ae31ab21e189aa77b4c113f849219c4bfb80784d6ed50f5ab9",
  "第578条": "7e5985dcd909ec7b0b0c085b8a0e3ebe1a6605356729e609ec5ab68b15af0763",
  "第612条の2": "dec96fc2df970a51de140d358c2d75840848cbf6c4ffda2274188831793439b0",
};

// 事例の要約は各公表資料に基づく。recordId はサイト内の関連個票へのリンク用。
export const CASE_SOURCES_CHECKED_ON = "2026-12-12";

export type ArticleFatalAccident = {
  hazard: HazardTypeSlug;
  scene: string;
  comparisonNote: string;
  articleNum: string;
  paragraph: number;
  item?: string;
  quote: string;
  recordId: string;
  recordKeyword: string;
  summary: string;
  publisher: string;
  sourceUrl: string;
  sourceLocation?: string;
};

// 同じ事故の型でも、原文で確認する作業・場所が違う場合は別の行にする。
// scene は比較する範囲。事例での義務の有無や違反の認定は行わない。
export const articleFatalAccidentMap: readonly ArticleFatalAccident[] = [
  {
    hazard: "fall",
    scene: "梁の上での建て方と作業床",
    comparisonNote: "作業床の端と開口部等は第1項の対象外です。作業床を設けることが困難な場合の措置は第2項にあります。",
    articleNum: "第518条",
    paragraph: 1,
    quote:
      "高さが二メートル以上の箇所（作業床の端、開口部等を除く。）で作業を行なう場合において墜落により労働者に危険を及ぼすおそれのあるときは、足場を組み立てる等の方法により作業床を設けなければならない。",
    recordId: "2022-D-000247",
    recordKeyword: "梁",
    summary: "住宅の建て方中、梁の上から基礎のコンクリートに墜落しました。",
    publisher: "宮崎労働局",
    sourceUrl: "https://jsite.mhlw.go.jp/miyazaki-roudoukyoku/content/contents/001842722.pdf#page=4",
  },
  {
    hazard: "fall",
    scene: "作業床の端からの墜落",
    comparisonNote: "囲い等の設置が著しく難しい場合や、作業のため一時的に外す場合の措置は第2項で確認できます。",
    articleNum: "第519条",
    paragraph: 1,
    quote:
      "高さが二メートル以上の作業床の端、開口部等で墜落により労働者に危険を及ぼすおそれのある箇所には、囲い、手すり、覆い等",
    recordId: "2023-D-000082",
    recordKeyword: "作業床",
    summary: "学校の屋上で、作業床の端から墜落しました。",
    publisher: "東京労働局",
    sourceUrl: "https://jsite.mhlw.go.jp/tokyo-roudoukyoku/content/contents/002148748.pdf#page=17",
  },
  {
    hazard: "fall",
    scene: "スレート屋根での踏み抜きの可能性",
    comparisonNote: "歩み板から屋根へ移る場所に着目し、踏み抜きのおそれがある範囲を確認してください。",
    articleNum: "第524条",
    paragraph: 1,
    quote:
      "スレート、木毛板等の材料でふかれた屋根の上で作業を行なう場合において、踏み抜きにより労働者に危険を及ぼすおそれのあるとき",
    recordId: "2023-D-000110",
    recordKeyword: "スレート",
    summary: "倉庫の屋根の塗り替え準備中、歩み板から移った際にスレートを踏み抜きました。",
    publisher: "神奈川労働局",
    sourceUrl: "https://jsite.mhlw.go.jp/kanagawa-roudoukyoku/content/contents/001850750.pdf#page=29",
  },
  {
    hazard: "caught-in",
    scene: "ベルトコンベアへの巻き込まれ",
    comparisonNote: "条文に挙がる回転軸やベルトなど、作業者が触れるおそれのある部分を確認します。",
    articleNum: "第101条",
    paragraph: 1,
    quote:
      "機械の原動機、回転軸、歯車、プーリー、ベルト等の労働者に危険を及ぼすおそれのある部分には、覆い、囲い、スリーブ、踏切橋等",
    recordId: "2021-D-000125",
    recordKeyword: "ベルトコンベア",
    summary: "砕石プラントで、ベルトコンベアに右腕などを巻き込まれた作業者が見つかりました。",
    publisher: "石川労働局",
    sourceUrl: "https://jsite.mhlw.go.jp/ishikawa-roudoukyoku/content/contents/001464741.pdf#page=1",
  },
  {
    hazard: "caught-in",
    scene: "加工室内の清掃と機械の運転停止",
    comparisonNote: "ただし書では、運転中に作業する必要性と、危険な箇所に覆いを設けるなどの措置の両方を確認します。停止後の第三者による起動の防止は第2項で確認できます。",
    articleNum: "第107条",
    paragraph: 1,
    quote:
      "機械（刃部を除く。）の掃除、給油、検査、修理又は調整の作業を行う場合において、労働者に危険を及ぼすおそれのあるときは、機械の運転を停止しなければならない。ただし、機械の運転中に作業を行わなければならない場合において、危険な箇所に覆いを設ける等の措置を講じたときは、この限りでない。",
    recordId: "2023-D-000542",
    recordKeyword: "加工テーブル",
    summary: "加工室内の切りくずを清掃中、加工テーブルが動き、作業者が内壁との間にはさまれました。",
    publisher: "神奈川労働局",
    sourceUrl: "https://jsite.mhlw.go.jp/kanagawa-roudoukyoku/content/contents/001850751.pdf#page=31",
  },
  {
    hazard: "struck-by",
    scene: "ドラグショベルの旋回範囲への立入り",
    comparisonNote: "機械が旋回する範囲と人の通り道を照らし合わせ、立入りの禁止と、誘導者が誘導する場合のただし書を確認します。",
    articleNum: "第158条",
    paragraph: 1,
    quote: "運転中の車両系建設機械に接触することにより危険が生ずるおそれのある箇所",
    recordId: "2023-D-000611",
    recordKeyword: "ドラグショベル",
    summary: "作業半径内に入った作業者に、旋回したドラグショベルのバケットが当たりました。",
    publisher: "群馬労働局",
    sourceUrl: "https://jsite.mhlw.go.jp/gunma-roudoukyoku/content/contents/001762736.pdf#page=7",
  },
  {
    hazard: "struck-by",
    scene: "荷受け中のフォークリフトとの接触",
    comparisonNote: "機械本体に加えて荷との接触も対象です。立入りの禁止と、誘導者が誘導する場合のただし書を確認します。",
    articleNum: "第151条の7",
    paragraph: 1,
    quote: "運転中の車両系荷役運搬機械等又はその荷に接触することにより危険が生ずるおそれのある箇所",
    recordId: "2023-D-000207",
    recordKeyword: "フォークリフト",
    summary: "荷受け作業の場所に歩いて戻る途中、後退してきたフォークリフトにひかれました。",
    publisher: "佐賀労働局",
    sourceUrl: "https://jsite.mhlw.go.jp/saga-roudoukyoku/content/contents/001620075.pdf#page=3",
  },
  {
    hazard: "flying-falling-object",
    scene: "積み上げ作業中のコイルの落下",
    comparisonNote: "積み上げる場所と周囲の作業者の位置を照らし合わせ、落下した物が届く範囲を考えます。",
    articleNum: "第537条",
    paragraph: 1,
    quote:
      "作業のため物体が落下することにより、労働者に危険を及ぼすおそれのあるときは、防網の設備を設け、立入区域を設定する等",
    recordId: "2023-D-000041",
    recordKeyword: "コイル",
    summary: "クレーンで鋼板コイルを積み上げているときに、コイルが落下して別の作業者に当たりました。",
    publisher: "三重労働局",
    sourceUrl: "https://jsite.mhlw.go.jp/mie-roudoukyoku/content/contents/001828064.pdf#page=2",
  },
  {
    hazard: "flying-falling-object",
    scene: "解体作業中の部品の飛来",
    comparisonNote: "部品を外すときに、どの方向に飛び出すおそれがあるかを考えます。",
    articleNum: "第538条",
    paragraph: 1,
    quote:
      "作業のため物体が飛来することにより労働者に危険を及ぼすおそれのあるときは、飛来防止の設備を設け、労働者に保護具を使用させる等",
    recordId: "2022-D-000341",
    recordKeyword: "シリンダー",
    summary: "ダンプの解体中、固定ねじが破断し、飛んできたシリンダーが作業者に当たりました。",
    publisher: "宮崎労働局",
    sourceUrl: "https://jsite.mhlw.go.jp/miyazaki-roudoukyoku/content/contents/001489445.pdf#page=2",
  },
  {
    hazard: "collapse",
    scene: "下水道工事で掘削した側面の崩壊",
    comparisonNote: "掘削後に底面を整える作業でも、側面の崩壊を防ぐ措置に着目します。",
    articleNum: "第361条",
    paragraph: 1,
    quote: "明り掘削の作業を行う場合において、地山の崩壊又は土石の落下により危険を及ぼすおそれのあるとき",
    recordId: "2023-D-000087",
    recordKeyword: "掘削",
    summary: "下水道工事で掘削した底面を整えていたところ、側面の岩塊が崩落しました。",
    publisher: "国土交通省",
    sourceUrl: "https://www.mlit.go.jp/mizukokudo/sewerage/content/001741463.pdf#page=46",
  },
  {
    hazard: "electric-shock",
    scene: "通電中の電線の取扱いと低圧活線作業",
    comparisonNote: "取り扱う電路と作業内容に着目し、条文が対象とする低圧の充電電路での作業を確認します。",
    articleNum: "第346条",
    paragraph: 1,
    quote:
      "低圧の充電電路の点検、修理等当該充電電路を取り扱う作業を行なう場合において、当該作業に従事する労働者について感電の危険が生ずるおそれのあるとき",
    recordId: "2023-D-000321",
    recordKeyword: "電線",
    summary: "電力計への接続のため、通電中の電線を切断しようとした際に感電しました。",
    publisher: "建災防石川支部",
    sourceUrl: "https://www.kensaibou-ishikawa.jp/wp/wp-content/uploads/2024/07/%E5%8A%B4%E5%83%8D%E7%81%BD%E5%AE%B3%E7%99%BA%E7%94%9F%E7%8A%B6%E6%B3%81R6.6.30.pdf#page=1",
  },
  {
    hazard: "traffic-road",
    scene: "貨物自動車の運転位置を離れた後の逸走",
    comparisonNote: "走行と作業装置の運転位置が異なる貨物自動車で、作業装置の運転位置で装置を運転する場合や運転しようとする場合には、第1項ただし書と第3項・第4項の逸走防止措置を確認してください。",
    articleNum: "第151条の11",
    paragraph: 1,
    item: "二",
    quote:
      "原動機を止め、かつ、停止の状態を保持するためのブレーキを確実にかける等の車両系荷役運搬機械等の逸走を防止する措置を講ずること。",
    recordId: "2023-D-000018",
    recordKeyword: "ダンプトラック",
    summary: "運転者が降車した後に無人のダンプトラックが動き出し、運転者が塀などとの間にはさまれました。",
    publisher: "兵庫労働局",
    sourceUrl: "https://jsite.mhlw.go.jp/hyogo-roudoukyoku/content/contents/001835173.pdf#page=14",
  },
  {
    hazard: "harmful-substance",
    scene: "マンホール内での発電機の排気ガスと換気",
    comparisonNote: "機械を置く場所の自然換気と、排気ガスによる健康障害を防ぐための換気を分けて確認します。",
    articleNum: "第578条",
    paragraph: 1,
    quote:
      "自然換気が不十分なところにおいては、内燃機関を有する機械を使用してはならない。ただし、当該内燃機関の排気ガスによる健康障害を防止するため当該場所を換気するときは、この限りでない。",
    recordId: "2023-D-000614",
    recordKeyword: "発電機",
    summary: "マンホール内で発電機を使用していたところ、一酸化炭素中毒が発生しました。",
    publisher: "群馬労働局",
    sourceUrl: "https://jsite.mhlw.go.jp/gunma-roudoukyoku/content/contents/001762736.pdf#page=7",
  },
  {
    hazard: "hot-cold-contact",
    scene: "熱中症の疑いに気付いたときの報告体制",
    comparisonNote: "本人に自覚症状がある場合と周囲が異変に気付く場合の両方について、誰にどう報告するかを確認します。",
    articleNum: "第612条の2",
    paragraph: 1,
    quote:
      "熱中症が生じた疑いがあることを当該作業に従事する他の作業従事者が発見した場合にその旨の報告をさせる体制を整備し",
    recordId: "2023-D-000356",
    recordKeyword: "型枠",
    summary: "型枠の取り付け中に体調不良を指摘された作業者が休憩に向かい、その後、倒れているのを同僚が発見しました。",
    publisher: "山形労働局掲載の厚生労働省資料",
    sourceUrl: "https://jsite.mhlw.go.jp/yamagata-roudoukyoku/content/contents/001834552.pdf#page=9",
  },
  {
    hazard: "cut-abrasion",
    scene: "携帯用丸のこ盤と歯の接触予防装置",
    comparisonNote: "条文の対象は木材加工用丸のこ盤で、除外される機種もあります。切断した材料だけでは機種を判断できません。",
    articleNum: "第123条",
    paragraph: 1,
    quote:
      "木材加工用丸のこ盤（製材用丸のこ盤及び自動送り装置を有する丸のこ盤を除く。）には、歯の接触予防装置を設けなければならない。",
    recordId: "2022-D-000677",
    recordKeyword: "携帯用丸のこ盤",
    summary: "塩ビ管の切断に使っていた携帯用丸のこ盤で、作業者が右太ももを切りました。",
    publisher: "神奈川労働局",
    sourceUrl: "https://jsite.mhlw.go.jp/kanagawa-roudoukyoku/content/contents/001496744.pdf#page=3",
  },
  {
    hazard: "trip",
    scene: "融雪剤をまく作業中のすべり",
    comparisonNote: "作業する場所だけでなく、巡回中に歩く床面の状態にも着目します。",
    articleNum: "第544条",
    paragraph: 1,
    quote:
      "作業場の床面については、つまづき、すべり等の危険のないものとし、かつ、これを安全な状態に保持しなければならない。",
    recordId: "2023-D-000711",
    recordKeyword: "融雪剤",
    summary: "立体駐車場を巡回して融雪剤をまいていたときに、足を滑らせて転倒しました。",
    publisher: "兵庫労働局",
    sourceUrl: "https://jsite.mhlw.go.jp/hyogo-roudoukyoku/content/contents/001835173.pdf#page=14",
  },
  {
    hazard: "bump",
    scene: "無人のフォークリフトのフォークの位置",
    comparisonNote: "運転位置を離れるときの荷役装置の位置を確認します。第一号ではテールゲートリフターを除いています。",
    articleNum: "第151条の11",
    paragraph: 1,
    item: "一",
    quote: "フォーク、ショベル等の荷役装置（テールゲートリフターを除く。）を最低降下位置に置くこと。",
    recordId: "2022-D-000157",
    recordKeyword: "フォーク",
    summary: "フォークリフトで後退中、フォークが上がったまま無人で停車していた別のフォークリフトに激突しました。",
    publisher: "鹿児島労働局",
    sourceUrl: "https://jsite.mhlw.go.jp/kagoshima-roudoukyoku/content/contents/r4saigai_2023-0420-2.pdf#page=5",
  },
  {
    hazard: "drowning",
    scene: "排水槽の点検口からの転落",
    comparisonNote: "開口部の高さの条件を確認します。槽内の水深から、開口部から水面までの高さは判断できません。",
    articleNum: "第519条",
    paragraph: 1,
    quote:
      "高さが二メートル以上の作業床の端、開口部等で墜落により労働者に危険を及ぼすおそれのある箇所には、囲い、手すり、覆い等",
    recordId: "2022-D-000721",
    recordKeyword: "点検口",
    summary: "排水処理施設で、槽の上の点検口から槽内に転落しました。",
    publisher: "埼玉労働局",
    sourceUrl: "https://jsite.mhlw.go.jp/saitama-roudoukyoku/content/contents/001456861.pdf#page=1",
  },
  {
    hazard: "fire",
    scene: "ガソリンの蒸気と火災",
    comparisonNote: "給油する場所に着目し、引火性の物の蒸気が存在して火災などのおそれがある場合の措置を確認します。",
    articleNum: "第261条",
    paragraph: 1,
    quote: "引火性の物の蒸気、可燃性ガス又は可燃性の粉じんが存在して爆発又は火災が生ずるおそれのある場所",
    recordId: "2019-D-000419",
    recordKeyword: "ガソリン",
    summary: "高圧洗浄機に給油しようとしたとき、携行缶から出たガソリンの蒸気に引火しました。",
    publisher: "埼玉労働局講演資料",
    sourceUrl: "https://saitama-sanpai.or.jp/content/files/anzeneisei/torikumi/3/%E8%AC%9B%E6%BC%94%EF%BC%88%E5%9F%BC%E7%8E%89%E5%8A%B4%E5%83%8D%E5%B1%80%EF%BC%89.pdf#page=4",
  },
  {
    hazard: "explosion",
    scene: "使用済みドラム缶の溶断と爆発",
    comparisonNote: "缶内の可燃性気体に着目し、対象となる容器と、火気を使う前の措置を条文で確認します。",
    articleNum: "第285条",
    paragraph: 1,
    quote:
      "危険物を除去する等爆発又は火災の防止のための措置を講じた後でなければ、溶接、溶断その他火気を使用する作業又は火花を発するおそれのある作業をさせてはならない。",
    recordId: "2020-D-000273",
    recordKeyword: "ドラム缶",
    summary: "使用済みのドラム缶をガス溶断しようとした際、缶内の可燃性気体に引火して爆発しました。",
    publisher: "厚生労働省",
    sourceLocation: "死亡災害データベース 2020年 ID 273・275行目（WARP保存版Excel）",
    sourceUrl: "https://warp.ndl.go.jp/20261102/20261014010644/https://anzeninfo.mhlw.go.jp/anzen/sib_xls/sibou_db_r02.xlsx",
  },
  {
    hazard: "rupture",
    scene: "タイヤの組立て時の空気充てん",
    comparisonNote: "条文には空気圧縮機を用いる条件があります。公表資料からは充てんに使った機器を特定できません。",
    articleNum: "第328条の2",
    paragraph: 1,
    quote:
      "空気圧縮機を用いてタイヤに空気を充てんする作業を行うときは、タイヤの破裂等による危険を防止するため",
    recordId: "2020-D-000565",
    recordKeyword: "ホイールリング",
    summary: "タイヤをホイールに組み込む作業で、空気を入れていた作業者がホイールリングとともに吹き飛ばされました。",
    publisher: "陸上貨物運送事業労働災害防止協会",
    sourceUrl: "https://rikusai.or.jp/public/e-mail_magazine/no.119/615.pdf#page=5",
  },
  {
    hazard: "traffic-other",
    scene: "軌道の保線作業中の列車との接触",
    comparisonNote: "作業員と列車の位置関係に着目し、軌道上や軌道に近い場所での監視装置や監視人について確認します。",
    articleNum: "第554条",
    paragraph: 1,
    quote:
      "労働者と当該軌道を運行する車両とが接触する危険を防止するため、監視装置を設置し又は監視人を配置しなければならない。",
    recordId: "2023-D-000536",
    recordKeyword: "保線作業",
    summary: "線路でつき固め作業をしていた作業員が列車と接触しました。作業責任者は、列車の接近時にバラストを補充していたと述べています。",
    publisher: "運輸安全委員会",
    sourceUrl: "https://jtsb.mlit.go.jp/railway/rep-acci/RA2025-2-2.pdf#page=9",
  },
];

export function articleFatalAccidentStats(rows: readonly ArticleFatalAccident[]) {
  return {
    types: new Set(rows.map((row) => row.hazard)).size,
    articles: new Set(rows.map((row) => row.articleNum)).size,
    records: new Set(rows.map((row) => row.recordId)).size,
  };
}
