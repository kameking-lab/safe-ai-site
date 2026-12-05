# 安全AIポータル改修の前後比較

改修前は anzui1 が土台で撮影した画像、改修後はこのブランチで撮影した画像です。390×844px、1280×900px、動きを減らす端末設定で撮影しました。会員画面は架空名の表示見本です。

文字数は本文の先頭から対象要素の末尾までを数えています。空白、選択肢、閉じた詳細、読み上げ専用の文章を除き、検索欄だけ入力例を含みます。Yは文書先頭から対象上端までのCSSピクセルです。押す回数は対象ページ内で最初の目的を始めるまでの回数で、スクロールと文字入力は含めません。

## トップ・共通ナビ

| 対象 | 390pxの文字数 | 1280pxの文字数 | 押す回数 | 390px画像 | 1280px画像 |
|---|---:|---:|---|---|---|
| トップ・安衛法AI | 42 → 13 | 42 → 13 | 1 → 1 | [前](home-first-390.jpg) / [後](home-after-390.jpg) | [前](home-first-1280.jpg) / [後](home-after-1280.jpg) |
| トップ・KY用紙 | 606 → 29 | 687 → 29 | 1 → 1 | [前](home-first-390.jpg) / [後](home-after-390.jpg) | [前](home-first-1280.jpg) / [後](home-after-1280.jpg) |
| 上部メニュー・KY用紙 | 38 → 22 | 43 → 22 | 2 → 2 | [前](menu-390.jpg) / [後](menu-after-390.jpg) | [前](menu-1280.jpg) / [後](menu-after-1280.jpg) |
| PC左メニュー・KY用紙 | — | 27 → 27 | 1 → 1 | — | [前](sidebar-1280.jpg) / [後](sidebar-after-1280.jpg) |
| スマホ下部・全機能 | 17 → 16 | — | 1 → 1 | [前](bottom-bar-390.jpg) / [後](bottom-bar-after-390.jpg) | — |
| フッター・プライバシー | 240 → 6 | 240 → 6 | 1 → 1 | [前](footer-390.jpg) / [後](footer-after-390.jpg) | [前](footer-1280.jpg) / [後](footer-after-1280.jpg) |

トップ本文のKY用紙は390pxで3,574 → 342px、1280pxで2,068 → 318px。PCトップの教育・資格は全機能一覧を経由する3押しから、上部メニュー経由の2押しになりました。スマホでは下部の「学ぶ」から1押しです。

| トップの状態 | 390px画像 | 1280px画像 |
|---|---|---|
| 再訪 | [前](home-return-390.jpg) / [後](home-return-after-390.jpg) | [前](home-return-1280.jpg) / [後](home-return-after-1280.jpg) |
| 会員表示見本 | [前](home-member-390.jpg) / [後](home-member-after-390.jpg) | [前](home-member-1280.jpg) / [後](home-member-after-1280.jpg) |
| 会員表示見本のメニュー | [前](menu-member-390.jpg) / [後](menu-member-after-390.jpg) | [前](menu-member-1280.jpg) / [後](menu-member-after-1280.jpg) |

## ページ内の初動

| ページ・目的 | 390pxの文字数 / Y | 1280pxの文字数 / Y | 押す回数 | 390px画像 | 1280px画像 |
|---|---|---|---|---|---|
| `/risk` · 地域名を入力 | 88 → 40字 / 358 → 303px | 88 → 40字 / 299 → 247px | 1 → 1 | [前](risk-390.jpg) / [後](risk-after-390.jpg) | [前](risk-1280.jpg) / [後](risk-after-1280.jpg) |
| `/heat-illness-prevention` · 地域を選ぶ | 73 → 24字 / 431 → 260px | 73 → 24字 / 317 → 217px | 1 → 1 | [前](heat-illness-prevention-390.jpg) / [後](heat-illness-prevention-after-390.jpg) | [前](heat-illness-prevention-1280.jpg) / [後](heat-illness-prevention-after-1280.jpg) |
| `/ky/paper` · 作業内容を入力 | 71 → 29字 / 301 → 169px | 71 → 29字 / 208 → 118px | 1 → 1 | [前](ky--paper-390.jpg) / [後](ky--paper-after-390.jpg) | [前](ky--paper-1280.jpg) / [後](ky--paper-after-1280.jpg) |
| `/signage` · 現在の状態を読む | 82 → 82字 / 252 → 252px | 85 → 85字 / 159 → 159px | 0 → 0 | [前](signage-390.jpg) / [後](signage-after-390.jpg) | [前](signage-1280.jpg) / [後](signage-after-1280.jpg) |
| `/materials/safety-images` · 看板名を入力 | 63 → 36字 / 270 → 238px | 63 → 36字 / 222 → 190px | 1 → 1 | [前](materials--safety-images-390.jpg) / [後](materials--safety-images-after-390.jpg) | [前](materials--safety-images-1280.jpg) / [後](materials--safety-images-after-1280.jpg) |
| `/tools/construction-calculators` · 求めたい量を入力 | 156 → 116字 / 601 → 497px | 156 → 116字 / 428 → 384px | 1 → 1 | [前](tools--construction-calculators-390.jpg) / [後](tools--construction-calculators-after-390.jpg) | [前](tools--construction-calculators-1280.jpg) / [後](tools--construction-calculators-after-1280.jpg) |
| `/law-search` · 法令のキーワードを入力 | 66 → 40字 / 332 → 264px | 66 → 40字 / 309 → 241px | 1 → 1 | [前](law-search-390.jpg) / [後](law-search-after-390.jpg) | [前](law-search-1280.jpg) / [後](law-search-after-1280.jpg) |
| `/accident-news` · 最新報道の見出しを読む | 386 → 194字 / 999 → 532px | 386 → 194字 / 712 → 399px | 0 → 0 | [前](accident-news-390.jpg) / [後](accident-news-after-390.jpg) | [前](accident-news-1280.jpg) / [後](accident-news-after-1280.jpg) |
| `/fatal-accidents` · 死亡災害のキーワードを入力 | 291 → 106字 / 963 → 336px | 291 → 106字 / 539 → 268px | 1 → 1 | [前](fatal-accidents-390.jpg) / [後](fatal-accidents-after-390.jpg) | [前](fatal-accidents-1280.jpg) / [後](fatal-accidents-after-1280.jpg) |
| `/articles` · KY用紙の記入例を開く | 34 → 34字 / 256 → 256px | 34 → 34字 / 197 → 197px | 1 → 1 | [前](articles-390.jpg) / [後](articles-after-390.jpg) | [前](articles-1280.jpg) / [後](articles-after-1280.jpg) |
| `/training/visual-ky` · 回答を始める | 109 → 88字 / 589 → 557px | 109 → 88字 / 458 → 482px | 1 → 1 | [前](training--visual-ky-390.jpg) / [後](training--visual-ky-after-390.jpg) | [前](training--visual-ky-1280.jpg) / [後](training--visual-ky-after-1280.jpg) |
| `/education-certification` · 作業から資格を探す | 63 → 32字 / 236 → 204px | 63 → 32字 / 180 → 148px | 1 → 1 | [前](education-certification-390.jpg) / [後](education-certification-after-390.jpg) | [前](education-certification-1280.jpg) / [後](education-certification-after-1280.jpg) |
| `/services/automation` · 料金を見つける | 137 → 71字 / 512 → 324px | 137 → 71字 / 423 → 266px | 0 → 0 | [前](services--automation-390.jpg) / [後](services--automation-after-390.jpg) | [前](services--automation-1280.jpg) / [後](services--automation-after-1280.jpg) |
| `/training/safety-seminars` · 最初の教材を開く | 357 → 117字 / 1704 → 494px | 357 → 117字 / 1088 → 413px | 1 → 1 | [前](training--safety-seminars-390.jpg) / [後](training--safety-seminars-after-390.jpg) | [前](training--safety-seminars-1280.jpg) / [後](training--safety-seminars-after-1280.jpg) |
| `/goods` · 備えたい危険を選ぶ | 172 → 82字 / 533 → 264px | 172 → 82字 / 425 → 165px | 1 → 1 | [前](goods-390.jpg) / [後](goods-after-390.jpg) | [前](goods-1280.jpg) / [後](goods-after-1280.jpg) |
| `/safety-ai` · WBGTを開く | 232 → 71字 / 1134 → 238px | 232 → 71字 / 805 → 273px | 1 → 1 | [前](safety-ai-390.jpg) / [後](safety-ai-after-390.jpg) | [前](safety-ai-1280.jpg) / [後](safety-ai-after-1280.jpg) |
| `/search` · 検索語を入力 | 92 → 47字 / 295 → 215px | 92 → 47字 / 205 → 155px | 1 → 1 | [前](search-390.jpg) / [後](search-after-390.jpg) | [前](search-1280.jpg) / [後](search-after-1280.jpg) |
| `/features` · 主な機能で絞る | 184 → 29字 / 797 → 200px | 184 → 29字 / 450 → 156px | 1 → 1 | [前](features-390.jpg) / [後](features-after-390.jpg) | [前](features-1280.jpg) / [後](features-after-1280.jpg) |
| `/accidents` · 事故の作業名を入力 | 98 → 35字 / 355 → 249px | 98 → 35字 / 244 → 193px | 1 → 1 | [前](accidents-390.jpg) / [後](accidents-after-390.jpg) | [前](accidents-1280.jpg) / [後](accidents-after-1280.jpg) |
| `/circulars` · 通達のキーワードを入力 | 357 → 52字 / 966 → 225px | 357 → 52字 / 559 → 169px | 1 → 1 | [前](circulars-390.jpg) / [後](circulars-after-390.jpg) | [前](circulars-1280.jpg) / [後](circulars-after-1280.jpg) |
| `/glossary` · 用語を入力 | 179 → 51字 / 601 → 259px | 179 → 51字 / 306 → 176px | 1 → 1 | [前](glossary-390.jpg) / [後](glossary-after-390.jpg) | [前](glossary-1280.jpg) / [後](glossary-after-1280.jpg) |
| `/chemical-database` · 物質名・CAS番号を入力 | 267 → 92字 / 542 → 316px | 267 → 92字 / 341 → 229px | 1 → 1 | [前](chemical-database-390.jpg) / [後](chemical-database-after-390.jpg) | [前](chemical-database-1280.jpg) / [後](chemical-database-after-1280.jpg) |
| `/equipment-finder` · 安全用品のカテゴリを開く | 317 → 43字 / 676 → 232px | 317 → 43字 / 384 → 170px | 1 → 1 | [前](equipment-finder-390.jpg) / [後](equipment-finder-after-390.jpg) | [前](equipment-finder-1280.jpg) / [後](equipment-finder-after-1280.jpg) |
| `/site-records` · KY用紙を開く | 207 → 95字 / 427 → 338px | 207 → 47字 / 288 → 197px | 1 → 1 | [前](site-records-390.jpg) / [後](site-records-after-390.jpg) | [前](site-records-1280.jpg) / [後](site-records-after-1280.jpg) |
| `/site-records/calendar` · 今月の最初の項目をチェック | 155 → 55字 / 567 → 257px | 155 → 55字 / 415 → 206px | 1 → 1 | [前](site-records--calendar-390.jpg) / [後](site-records--calendar-after-390.jpg) | [前](site-records--calendar-1280.jpg) / [後](site-records--calendar-after-1280.jpg) |
| `/law-navi` · 現場の言葉を入力 | 285 → 26字 / 736 → 248px | 285 → 26字 / 382 → 252px | 1 → 1 | [前](law-navi-390.jpg) / [後](law-navi-after-390.jpg) | [前](law-navi-1280.jpg) / [後](law-navi-after-1280.jpg) |
| `/morning-briefing` · 最初のテーマを読む | 61 → 15字 / 284 → 229px | 61 → 15字 / 217 → 185px | 0 → 0 | [前](morning-briefing-390.jpg) / [後](morning-briefing-after-390.jpg) | [前](morning-briefing-1280.jpg) / [後](morning-briefing-after-1280.jpg) |
| `/ky-examples` · 建設業で絞る | 116 → 81字 / 418 → 299px | 116 → 81字 / 296 → 204px | 1 → 1 | [前](ky-examples-390.jpg) / [後](ky-examples-after-390.jpg) | [前](ky-examples-1280.jpg) / [後](ky-examples-after-1280.jpg) |
| `/education` · 教育・資格を探す | 55 → 26字 / 195 → 128px | 55 → 26字 / 124 → 80px | 1 → 1 | [前](education-390.jpg) / [後](education-after-390.jpg) | [前](education-1280.jpg) / [後](education-after-1280.jpg) |
| `/court-cases` · 裁判例検索を開く | 100 → 42字 / 308 → 221px | 100 → 42字 / 179 → 135px | 1 → 1 | [前](court-cases-390.jpg) / [後](court-cases-after-390.jpg) | [前](court-cases-1280.jpg) / [後](court-cases-after-1280.jpg) |
| `/health-checkup-scheduler` · e-Govで原文を確認 | 282 → 130字 / 590 → 431px | 282 → 130字 / 355 → 283px | 1 → 1 | [前](health-checkup-scheduler-390.jpg) / [後](health-checkup-scheduler-after-390.jpg) | [前](health-checkup-scheduler-1280.jpg) / [後](health-checkup-scheduler-after-1280.jpg) |
| `/site-records/inspection` · 機種を選ぶ | 145 → 91字 / 776 → 388px | 145 → 91字 / 458 → 252px | 1 → 1 | [前](site-records--inspection-390.jpg) / [後](site-records--inspection-after-390.jpg) | [前](site-records--inspection-1280.jpg) / [後](site-records--inspection-after-1280.jpg) |
| `/education-certification/finder` · 作業条件を選ぶ | 133 → 47字 / 495 → 256px | 184 → 47字 / 562 → 189px | 1 → 1 | [前](education-certification--finder-390.jpg) / [後](education-certification--finder-after-390.jpg) | [前](education-certification--finder-1280.jpg) / [後](education-certification--finder-after-1280.jpg) |
