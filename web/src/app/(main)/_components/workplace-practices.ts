// 個別ページの転送中も、確認した作業例と参照先だけをガイドで読めるようにする。
export const PRACTICE_REFS_CHECKED_ON = "2026-12-12";

export const workplacePractices = {
  "disability": {
    topic: "障害のある人への合図",
    keyPoints: [
      "作業を始める、止める、避難する場面に分け、今の合図で迷うところを本人に尋ねます。相談は他の人に聞かれない場所で行います。",
      "音声、文字、身振りなど本人が受け取りやすい方法を組み合わせます。通常の姿勢で合図が分かるか、安全な状態で試します。",
      "本人と共有範囲を相談して、交替者に伝える合図と応答方法を手順書に残します。配置を変えたら再確認します。",
    ],
    example: {
      title: "背を向けて検品する場合の工夫",
      example: "背後からの呼びかけに気付きにくい場合、机の正面で確認できる表示を用意し、本人が応答するまで次の工程を待つ手順を試します。箱を積むと表示が隠れるなら、表示位置と仮置き場所を一緒に見直します。",
      question: "担当者が休みの日はどうする？",
      answer: "代わりの担当者とも合図と返答を練習します。交替者には「表示を出し、返答を待つ」と具体的に伝え、診断名など作業に関係のない情報は申し送りから外します。",
    },
    resources: [
      { label: "法令を調べる", href: "/laws" },
      { label: "通達を調べる", href: "/circulars" },
      { label: "サイトへのお問い合わせ", href: "/contact" },
    ],
    officialRefs: [
      {
        label: "合理的配慮指針（厚生労働省）",
        href: "https://www.mhlw.go.jp/web/t_doc?dataId=00009600&dataType=0",
      },
      {
        label: "障害者雇用対策（厚生労働省）",
        href: "https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/koyou_roudou/koyou/shougaishakoyou/index.html",
      },
      {
        label: "高齢・障害・求職者雇用支援機構（JEED）",
        href: "https://www.jeed.go.jp/",
      },
    ],
  },
  "elderly": {
    topic: "高齢の作業者と通路を点検",
    keyPoints: [
      "屋内外の境目や床材の変わる場所を図面に記し、作業する時間帯に明るさと足元の見え方を確かめます。",
      "運ぶ荷物の大きさや持ち方を聞き、段差や曲がり角で視界を遮るものを洗い出します。",
      "通路の障害物や運搬方法を見直し、次の勤務で歩きやすさがどう変わったかを本人と確認します。",
    ],
    example: {
      title: "夕方だけ見えにくい倉庫の出口",
      example: "日中の巡視では目立つ段差でも、夕方には扉の影と重なることがあります。照明の向きや荷物の仮置き位置を見直し、改善後も同じ時間帯に出口の両側から床を確かめます。",
      question: "本人が「慣れている」と言ったら？",
      answer: "「最近、立ち止まって足元を見る場所はありますか」と行動を尋ねます。他の班にも同じ場所の見え方を聞き、通路全体の改善に生かします。",
    },
    resources: [
      { label: "法令を調べる", href: "/laws" },
      { label: "事故データベース", href: "/accidents" },
    ],
    officialRefs: [
      {
        label: "高年齢者の労働災害防止のための指針（厚生労働省、PDF）",
        href: "https://www.mhlw.go.jp/content/11300000/001654284.pdf",
      },
      {
        label: "職場における腰痛予防対策指針（厚生労働省）",
        href: "https://www.mhlw.go.jp/stf/houdou/youtsuushishin.html",
      },
    ],
  },
  "foreign-workers": {
    topic: "多言語での指示",
    keyPoints: [
      "使いやすい言語や文字を本人に尋ねます。通訳者には設備の写真と現場での呼び名を事前に渡します。",
      "指示を「どこで」「何をする」に分け、地図や実物を指しながら短く伝えます。",
      "指示を受けた人に待機位置を示してもらいます。聞き取れないときの合図を決め、班長も応答を練習します。",
    ],
    example: {
      title: "「下がって」をどう言い換えるか",
      example: "車両が来る前に「下がって」と言われても、後ろへ動くのか通路から出るのか迷います。安全な待機場所を決めたうえで「この柵の外で待ちます」と伝え、実際の柵と写真を照合します。",
      question: "通訳が交替すると言葉が変わります",
      answer: "写真に現場の呼び名、意図する動作、確認した訳語を添えて共有します。訳の意味が割れたときは作業を保留し、言語と作業の両方が分かる人に確認します。",
    },
    resources: [
      { label: "KY用紙", href: "/ky" },
      { label: "安全用語辞書", href: "/glossary" },
      { label: "法令を調べる", href: "/laws" },
      { label: "安全衛生の学習", href: "/e-learning/safety" },
    ],
    officialRefs: [
      {
        label: "外国人労働者に対する安全衛生教育の推進等について（厚生労働省）",
        href: "https://www.mhlw.go.jp/web/t_doc?dataId=00tc4244&dataType=1&pageNo=1",
      },
      {
        label: "母国語相談（外国人技能実習機構）",
        href: "https://www.otit.go.jp/trainee/ja/consult/contact/",
      },
      {
        label: "教材・テキスト販売（JITCO）",
        href: "https://www.jitco.or.jp/ja/service/material/",
      },
      {
        label: "外国人雇用対策（厚生労働省）",
        href: "https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/koyou_roudou/koyou/gaikokujin/index.html",
      },
      {
        label: "外国人労働者向けの相談窓口（厚生労働省）",
        href: "https://www.check-roudou.mhlw.go.jp/soudan/foreigner.html",
      },
    ],
  },
  "non-regular": {
    topic: "派遣・パートの引き継ぎ",
    keyPoints: [
      "受入担当者は依頼した業務と実際の持ち場を照合し、任せる作業と判断に迷ったときの連絡先を本人に示します。",
      "始業時に前回勤務からの変更点を現地で伝えます。担当者が不在の時間帯は代理の説明者を決めます。",
      "作業が変わるときは説明済みの範囲を確認します。派遣の場合は派遣元と派遣先で業務範囲や教育の分担に食い違いがないか確認します。",
    ],
    example: {
      title: "夕方の補充担当が朝礼に出られない場合",
      example: "昼に搬入口が閉鎖されたら、掲示の貼り替えに加え、夕方の受入担当へ変更を引き継ぎます。補充担当と一緒に迂回路を歩き、古い案内が残っていないか確認してから荷物を動かします。",
      question: "同じ職場で働いた経験があれば説明を省ける？",
      answer: "前回の勤務日以降に変わった設備、通路、担当者を一緒に確認します。経験した作業と今回の依頼が違えば、必要な説明や教育を確認するまで新しい作業を任せません。",
    },
    resources: [
      { label: "法令を調べる", href: "/laws" },
      { label: "事故データベース", href: "/accidents" },
    ],
    officialRefs: [
      {
        label: "派遣労働者に係る労働条件及び安全衛生の確保について（厚生労働省）",
        href: "https://www.mhlw.go.jp/web/t_doc?dataId=00tb5424&dataType=1&pageNo=1",
      },
      {
        label: "パートタイム・有期雇用労働者の雇用管理（厚生労働省）",
        href: "https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/0000046152.html",
      },
    ],
  },
  "lgbtq": {
    topic: "LGBTQと更衣場所",
    keyPoints: [
      "更衣場所の入口からロッカーまでを歩き、外からの視線、施錠、混雑、交替時間の制約を確認します。",
      "個別に使える場所や時間帯を整理し、利用方法を全員に案内します。本人が望まない別室利用を一方的に決めないようにします。",
      "貸与品は寸法と作業への適合を個別に確認し、交換の申出を人前で行わずに済む窓口を決めます。",
    ],
    example: {
      title: "応援先に個室があるか分からないとき",
      example: "応援の手配担当が、全員分の準備として更衣場所の選択肢と鍵の受け渡しを照会します。本人には移動前に見取り図と利用時間を示し、希望する方法で勤務に間に合うか相談します。",
      question: "予約表に利用理由を書いてもらう？",
      answer: "空き時間の管理だけなら「使用中」の表示で足りるか検討します。利用者の氏名や事情が掲示から分からないようにし、管理上必要な連絡は個別に行います。",
    },
    resources: [
      { label: "法令を調べる", href: "/laws" },
      { label: "通達を調べる", href: "/circulars" },
    ],
    officialRefs: [
      {
        label: "職場におけるハラスメントの防止（厚生労働省）",
        href: "https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/koyou_roudou/koyoukintou/seisaku06/index.html",
      },
      {
        label: "総合労働相談コーナー（厚生労働省）",
        href: "https://www.mhlw.go.jp/general/seido/chihou/kaiketu/soudan.html",
      },
    ],
  },
  "sogi": {
    topic: "性的指向・性自認に関する相談",
    keyPoints: [
      "人目を避けて話せる場所を選び、今も続く言動や差し迫った危険があるか、本人が望む連絡方法は何かを確認します。",
      "聞いた事実と相談者の希望を分けて記録します。記録の保管先と閲覧者、対応に必要な共有の範囲を説明します。",
      "関係者への確認で本人が特定される可能性も伝え、進め方と次回の連絡方法を相談します。対応後に詮索や不利益が生じていないか確かめます。",
    ],
    example: {
      title: "休憩室で私生活を繰り返し聞かれる場合",
      example: "班長はその場で「答えたくない私生活の質問はやめましょう」と言動を止めます。後から個別に話を聞き、全体への注意喚起で相談者や具体的なやり取りを明かさずに済むか検討します。",
      question: "上司に相談記録をそのまま転送してよい？",
      answer: "上司に依頼する対応を明確にし、必要な情報と伝え方を本人と確認します。上司が相談の対象なら別の窓口を選びます。安全確保のため緊急の共有が必要な場合も範囲を絞ります。",
    },
    resources: [
      { label: "通達を調べる", href: "/circulars" },
    ],
    officialRefs: [
      {
        label: "職場のパワーハラスメント防止指針（厚生労働省）",
        href: "https://www.mhlw.go.jp/web/t_doc?dataId=00011660&dataType=0",
      },
      {
        label: "職場におけるハラスメントの防止（厚生労働省）",
        href: "https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/koyou_roudou/koyoukintou/seisaku06/index.html",
      },
      {
        label: "性的マイノリティに関する偏見や差別をなくしましょう（法務省）",
        href: "https://www.moj.go.jp/JINKEN/jinken04_00126.html",
      },
    ],
  },
  "remote": {
    topic: "在宅勤務",
    keyPoints: [
      "普段の席で画面への映り込み、文字の読みやすさ、入力中の腕の位置を確認します。長く続けるとつらい動作をメモします。",
      "会議と入力作業が連続する時間帯を調べ、予定の間に姿勢を変えたり席を離れたりできる余地を作ります。",
      "終業の伝え方と緊急連絡の手段をチームで決めます。時間外に対応した仕事は実際の作業時間とともに記録します。",
    ],
    example: {
      title: "午後の会議で画面が読みにくいとき",
      example: "窓からの光を避けようと体をひねっている場合は、机や画面の向きを変え、同じ午後の時間帯に確認します。配置を変えられないなら、遮光や表示の拡大を試し、必要な備品を上司に相談します。",
      question: "自宅の写真を共有せずに相談できる？",
      answer: "まず「窓は背後、午後だけ画面に反射」と文章や簡単な見取り図で状況を伝えます。画像が必要な場合も、目的と閲覧者を確認し、家族や私物の写り込みを避けます。",
    },
    resources: [
      { label: "法令を調べる", href: "/laws" },
      { label: "安全衛生の学習", href: "/e-learning/safety" },
    ],
    officialRefs: [
      {
        label: "テレワークの適切な導入及び実施の推進のためのガイドライン（厚生労働省）",
        href: "https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/koyou_roudou/roudoukijun/shigoto/guideline.html",
      },
      {
        label: "情報機器作業における労働衛生管理のためのガイドライン（厚生労働省、PDF）",
        href: "https://www.mhlw.go.jp/content/000580827.pdf",
      },
    ],
  },
};
