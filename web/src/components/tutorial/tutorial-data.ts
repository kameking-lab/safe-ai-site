/** 使い方の手順。NETIS回答資料・紹介資料と同じ画面と順番。box は画像に対する%（左, 上, 幅, 高さ）。 */
export type TutorialStep = {
  title: string;
  image: string;
  width: number;
  height: number;
  alt: string;
  boxes?: readonly (readonly [number, number, number, number])[];
};
export type TutorialChapter = {
  id: string;
  title: string;
  name: string;
  href: string;
  mascot: string;
  steps: readonly TutorialStep[];
};

export const TUTORIAL: readonly TutorialChapter[] = [
  {
    id: "photo-ky",
    title: "写真から危険予知を作る",
    name: "写真からKY",
    href: "/ky/photo",
    mascot: "/mascot/mascot-pointing.webp",
    steps: [
      { title: "撮って、話す", image: "kyp-1", width: 860, height: 1119, alt: "倉庫の写真と、「倉庫で台車を使って荷物を運びます。特に転倒と、台車との接触を防ぎたいです。」と書いた説明の欄" },
      { title: "3組を確かめる", image: "kyp-2", width: 860, height: 755, alt: "点数の高い順に3組が選ばれた危険と対策の候補" },
      { title: "サインを書く", image: "kyp-3", width: 860, height: 783, alt: "参加者の名前のボタンと、指で書くサインの欄" },
      { title: "記録になる", image: "kyp-4", width: 860, height: 825, alt: "日付・場所・天気・写真・危険と対策3組が並んだKYの記録" },
    ],
  },
  {
    id: "ask",
    title: "法律をAIに聞く",
    name: "安衛法AI",
    href: "/chatbot",
    mascot: "/mascot/mascot-law-reading.webp",
    steps: [
      { title: "ふだんの言葉で書いて送る", image: "ask-1", width: 860, height: 200, alt: "質問欄に「屋内で有機溶剤を使って塗装します。換気設備は必要ですか？」と書き、送信ボタンを押す画面", boxes: [[83.5, 37, 13, 50]] },
      { title: "答えを読む", image: "ask-2", width: 860, height: 688, alt: "密閉設備、局所排気装置などが必要という答えと、根拠の有機溶剤中毒予防規則第5条が出た画面", boxes: [[0.6, 58, 79, 7.6]] },
      { title: "根拠の条文を確かめる", image: "ask-3", width: 860, height: 651, alt: "有機溶剤中毒予防規則第5条第1項の本文と、公式原文へのリンク", boxes: [[1, 22.2, 16, 8]] },
      { title: "条件を選んで絞る", image: "ask-4", width: 860, height: 244, alt: "第1種・第2種・第3種から選ぶボタン", boxes: [[1, 54, 49, 41]] },
    ],
  },
  {
    id: "estimate",
    title: "化学物質の危険を調べる",
    name: "化学物質RA",
    href: "/chemical-ra",
    mascot: "/mascot/mascot-chemical-lab.webp",
    steps: [
      { title: "物質を選ぶ", image: "ra-1", width: 860, height: 652, alt: "トルエンを選び、含有率に20%と入れた画面" },
      { title: "作業のようすを選ぶ", image: "ra-2", width: 860, height: 759, alt: "液体、少量、全体換気を選んだ画面" },
      { title: "リスクを見る", image: "ra-3", width: 860, height: 685, alt: "レベル4（大きい）と、吸入・経皮・危険性ごとの判定" },
      { title: "対策の前と後を比べる", image: "ra-4", width: 860, height: 389, alt: "局所排気装置にすると、吸入（短時間）がレベル3からレベル2に下がる表示", boxes: [[18.3, 33.4, 47.8, 21.6]] },
      { title: "保存・印刷する", image: "ra-5", width: 860, height: 512, alt: "記録の名前の欄と、保存・印刷・CSVのボタン", boxes: [[2, 57.8, 96, 19.5]] },
    ],
  },
  {
    id: "search",
    title: "事故の例をさがす",
    name: "死亡事故の事例",
    href: "/fatal-accidents",
    mascot: "/mascot/mascot-detective.webp",
    steps: [
      { title: "業種と作業の言葉で探す", image: "acc-4", width: 860, height: 567, alt: "死亡事故データベースで建設業・「塗装」と入れ、41件のうち墜落・転落が34件と出た画面", boxes: [[1.9, 11.3, 79.7, 16], [4.3, 81.7, 27, 9.5]] },
      { title: "事例を読む", image: "acc-case", width: 860, height: 416, alt: "2023年12月、外壁・屋根塗装工事で足場の外側のシートを外していて墜落した事例" },
      { title: "業種で多い事故を見る", image: "acc-2", width: 860, height: 355, alt: "墜落・転落が38.4%、1,546件のうち593件という表示", boxes: [[2, 27, 96, 49]] },
      { title: "多い月を見る", image: "acc-3", width: 860, height: 544, alt: "月別の死亡災害の件数" },
    ],
  },
  {
    id: "follow",
    title: "法改正を見る",
    name: "法改正・通達",
    href: "/whats-new",
    mascot: "/mascot/mascot-news-read.webp",
    steps: [
      { title: "「法改正」を選ぶ", image: "law-1", width: 860, height: 933, alt: "新着一覧で法改正を選んだ画面", boxes: [[26.6, 22.4, 23, 10]] },
      { title: "開いて、施行日を見る", image: "law-2", width: 860, height: 512, alt: "有機溶剤中毒予防規則の公布日、施行日、改正法令", boxes: [[2, 44, 40, 11]] },
      { title: "別の例：対象と対応を見る", image: "law-3", width: 860, height: 560, alt: "産業医の退任報告の施行日、対象、対応と公式原文のボタン", boxes: [[7, 38, 70, 17]] },
    ],
  },
];
