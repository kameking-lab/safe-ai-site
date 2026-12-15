import { AI_INPUTS, AI_RETENTION, AI_TRAINING } from "@/lib/ai-processing-copy";
import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import { OPERATOR_INFO_PATH } from "@/lib/public-operator";
import type { Metadata } from "next";
import { withSiteOpenGraph } from "@/lib/seo-metadata";
import { PageContainer } from "@/components/layout";

import { PageJsonLd } from "@/components/page-json-ld";
import { PrivacyCookieStatus } from "@/components/privacy/cookie-status";
export const metadata: Metadata = {
  title: "プライバシーポリシー",
  description: "安全AIポータルのプライバシーポリシー。個人情報の取り扱いについて説明しています。",
  alternates: { canonical: "/privacy" },
  openGraph: withSiteOpenGraph("/privacy", {
    title: "プライバシーポリシー",
    description: "安全AIポータルのプライバシーポリシー。個人情報の取り扱いについて説明しています。",
  }),
};

export default function PrivacyPage() {
  return (
    <PageContainer width="narrow" className="space-y-8">
      {/* SEO: WebPage + BreadcrumbList */}
      <PageJsonLd name="プライバシーポリシー" description="安全AIポータルのプライバシーポリシー。個人情報の取り扱いについて説明しています。" path="/privacy" />
        <div>
          <h1 className="text-xl font-bold text-slate-900">プライバシーポリシー</h1>
          <p className="mt-2 text-sm text-slate-500">最終更新日　<time dateTime="2026-12-12">2026年12月12日</time></p>
        </div>

        <nav aria-label="プライバシーポリシーの目次" className="flex flex-wrap gap-x-5 rounded-xl bg-slate-50 px-4 py-2 text-sm font-bold text-emerald-900 [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center [&_a]:underline">
          <a href="#operator">運営者・連絡先</a>
          <a href="#collection">取得する情報</a>
          <a href="#purpose">利用目的</a>
          <a href="#external-services">委託先</a>
          <a href="#ai-processing">AIへの入力</a>
          <a href="#retention">保有期間</a>
          <a href="#cookies">Cookieと広告</a>
          <a href="#cookie-status">現在の設定</a>
          <a href="#requests">開示・訂正・削除の請求</a>
          <a href="#ios-app">iOSアプリ</a>
        </nav>

        <section id="security" className="scroll-mt-24 space-y-3">
          <h2 className="text-base font-bold text-slate-900">情報を守るための取り組み</h2>
          <ul className="ml-4 space-y-1 text-sm text-slate-600">
            <li className="list-disc">通信は暗号化（HTTPS）して送受信します。</li>
            <li className="list-disc">ログインは Google などの外部アカウントで行い、パスワードを当サイトに保存しません。</li>
            <li id="oauth" className="list-disc scroll-mt-24">
              Google・Apple のログインで受け取るのは、氏名、メールアドレス、プロフィール画像（標準のログイン範囲）だけです。本人確認と、会員のデータ・購入の持ち主の識別に使います。Google Drive、連絡先、カレンダーの権限は要求しません。ログインしなくても資料の閲覧・検索は使えます。登録情報の削除は<a className="underline hover:text-emerald-700" href="/contact?category=other">お問い合わせ</a>（アプリでは{!PUBLIC_COMMERCE_PAUSED && "「会員・Pro」の"}アカウント削除）から依頼できます。
            </li>
            <li className="list-disc">お問い合わせ・ご相談・メール登録の内容は、第3項の目的以外に使いません。問い合わせ受信・フィードバック・メルマガ登録のサーバーログには、氏名・メールアドレス・相談内容を記録しません。</li>
            <li className="list-disc">AIへの質問は、名前や住所などを書かなくても使えます。個人情報らしい入力を検知した場合は外部へ送信しません。</li>
            <li className="list-disc">
              技術的な対策の詳細は
              <a className="underline hover:text-emerald-700" href="/security">セキュリティページ</a>
              をご覧ください。
            </li>
          </ul>
        </section>
        <section id="operator" className="scroll-mt-24 space-y-3">
          <h2 className="text-base font-bold text-slate-900">1. 事業者の名称・連絡先</h2>
          <p className="text-sm leading-7 text-slate-600">
            本サービス「安全AIポータル」（以下「本サービス」）の個人情報取扱窓口は、安全AIポータル編集部（以下「当方」）です。
            運営会社については<a className="underline hover:text-emerald-700" href={OPERATOR_INFO_PATH}>運営者情報</a>をご覧ください。
            個人情報に関するご連絡は
            <a className="underline hover:text-emerald-700" href="/contact?category=other">お問い合わせフォーム</a>
            の「その他」からお送りください。
          </p>
        </section>

        <section id="collection" className="scroll-mt-24 space-y-3">
          <h2 className="text-base font-bold text-slate-900">2. 取得する情報と取得方法</h2>
          <p className="text-sm leading-7 text-slate-600">
            当方は、以下の情報を取得します。
          </p>
          <ul className="ml-4 space-y-1 text-sm text-slate-600">
            <li className="list-disc">
              <span className="font-semibold text-slate-700">お問い合わせフォーム（/contact）</span>
              から取得する情報は、ご用件、お名前、メールアドレス、本文、任意で入力した{!PUBLIC_COMMERCE_PAUSED && "会社名・電話番号・希望時期・人数・地域・実施方法・予算感・"}テーマです。送信確定後、メール配信サービスを経由して運営者へ通知します。受付メールの配信が有効な場合は入力されたメールアドレスへ送信し、受付メールが送信されなかった場合は完了画面に控えを表示します。
            </li>
            <li className="list-disc">
              <span className="font-semibold text-slate-700">アクセスログ</span>
              ：IPアドレス、ユーザーエージェント、アクセス日時、参照元URL、リクエストパス
            </li>
            <li className="list-disc">
              <span className="font-semibold text-slate-700">Cookie・ローカルストレージ</span>
              ：表示言語、表示サイズ、ふりがな表示設定、KY用紙・打合せ・安全記録のドラフト、選択地点、テーマ設定などの利用者設定・現場記録。
            </li>
            <li className="list-disc">
              <span className="font-semibold text-slate-700">お問い合わせの下書き</span>
              ：入力内容はこのブラウザに一時保存します。用件が指定されたリンクから開くと、用件を切り替えるたびにその用件の下書きを表示します。リンクでテーマも指定された場合は、そのテーマ専用の下書きを使います。用件の指定がない場合は、用件を変えても同じ下書きを使います。
              最後の保存から24時間を過ぎた下書きは、次にその下書きを読み込む際に削除します。共有端末では、使った下書きごとに「下書きを消去」を選んでください。
            </li>
            <li className="list-disc">
              <span className="font-semibold text-slate-700">AI 機能の入力内容</span>
              ：{AI_INPUTS}
            </li>
            <li className="list-disc">
              <span className="font-semibold text-slate-700">メール通知の購読情報</span>
              （/api/notify/subscribe を利用する場合）：メールアドレス、通知条件、選択地点
            </li>
          </ul>
          <p className="text-sm leading-7 text-slate-600">
            なお、サーバーサイドのアプリケーションログ（問い合わせ受信・フィードバック・メルマガ登録）には、氏名・メールアドレス・相談内容等の個人情報は記録しません。ログに含まれるのはカテゴリ、文字数、受信日時などの非個人情報のみです。
          </p>
        </section>

        <section id="purpose" className="scroll-mt-24 space-y-3">
          <h2 className="text-base font-bold text-slate-900">3. 利用目的</h2>
          <ul className="ml-4 space-y-1 text-sm text-slate-600">
            <li className="list-disc">{PUBLIC_COMMERCE_PAUSED ? "お問い合わせへの返信、掲載内容の訂正、不具合や個人情報に関するご請求への対応" : "お問い合わせ・導入相談への返信、見積り、打合せ調整"}</li>
            {!PUBLIC_COMMERCE_PAUSED && (
              <li className="list-disc">業務自動化、AI活用、講習・研修、講習会資料、マニュアル・手順書作成の相談受付、返信、見積り、打合せ調整</li>
            )}
            <li className="list-disc">AI機能（法令チャット、KY支援、音声入力の補正、建設計算ツールの検索支援、事故事例分析）の提供</li>
            <li className="list-disc">気象警報・安全情報のメール通知配信（購読者のみ）</li>
            <li className="list-disc">月次メールダイジェスト（法改正・労災速報のまとめ）の配信（購読者のみ）。解除時は配信停止状態に変更します。コンタクト情報自体の削除は、お問い合わせ窓口から別途請求できます</li>
            <li className="list-disc">サービスの安定運用・障害調査・不正アクセス防止・セキュリティ確保</li>
            <li className="list-disc">利用傾向の統計分析、機能改善、品質向上</li>
            <li className="list-disc">広告の配信とパーソナライズ、広告の効果測定、不正利用防止</li>
            <li className="list-disc">法令・行政機関・裁判所の要請に応じた対応</li>
          </ul>
        </section>

        <section id="external-services" className="scroll-mt-24 space-y-3">
          <h2 className="text-base font-bold text-slate-900">4. 第三者提供・委託先（越境移転を含む）</h2>
          <p className="text-sm leading-7 text-slate-600">
            当方は、利用目的の達成に必要な範囲で、以下の外部事業者に情報の取扱いを委託しています。
            AI事業者及びホスティング事業者は、利用者の入力・アクセスログを各社のプライバシーポリシーに従って取り扱います。
          </p>
          <ul className="ml-4 space-y-1 text-sm text-slate-600">
            <li className="list-disc">
              <span className="font-semibold text-slate-700">ホスティング／CDN</span>
              ：Vercel Inc.（米国）— 本サービスの配信・サーバーレス関数実行・アクセスログ処理
            </li>
            <li className="list-disc">
              <span className="font-semibold text-slate-700">生成AI</span>
              ：Google LLC（米国・Gemini API）— 第2項に記載したAI機能に利用。入力内容は Google のポリシーに従い処理されます
            </li>
            <li className="list-disc">
              <span className="font-semibold text-slate-700">気象データ</span>
              ：気象庁 (jma.go.jp)、Open-Meteo（欧州）— 警報・予報情報の取得
            </li>
            <li className="list-disc">
              <span className="font-semibold text-slate-700">決済</span>
              ：{!PUBLIC_COMMERCE_PAUSED && "ウェブのPro購読はStripe、"}iOSアプリの購読はApple（App Store）とRevenueCatで処理します。会員対応ID、商品・取引識別子、購読期間・購入環境・購読イベントを購入処理、復元、権利確認、二重購入防止のために扱います。カード情報は決済事業者が処理します
            </li>
            <li className="list-disc">
              <span className="font-semibold text-slate-700">メール送信</span>
              ：Resend, Inc.（米国）— 通知メール・お問い合わせ転送（サーバー側の配信設定が有効な場合のみ）
            </li>
            <li className="list-disc">
              <span className="font-semibold text-slate-700">クラウドデータ保存</span>
              ：Supabase, Inc. — 構成済み環境では、認証済み利用者からサーバー側で導出した非可逆識別子とともに KY、作業員、打合せ、化学物質RA、Web Push購読等を同期する場合があります。未認証時のクラウド同期は無効で、端末内のみの保存とは別に取り扱われます
            </li>
            <li className="list-disc">
              <span className="font-semibold text-slate-700">アクセス解析・広告配信</span>
              ：Google Analytics によるアクセス解析は、許可を得た場合に行います。Google AdSense の広告スクリプトは、対象ページを開いたときに読み込みます。Google は、これらのサービスを利用するサイトでの情報の取り扱いを公開しています。詳細と設定方法は第6項をご覧ください。
            </li>
            <li className="list-disc">
              <span className="font-semibold text-slate-700">アフィリエイト</span>
              ：Amazon.co.jp、楽天市場等の広告事業者 — 商品リンククリック時は各サービスのポリシーが適用されます
            </li>
          </ul>
          <p className="text-sm leading-7 text-slate-600">
            上記のうち、個人情報が保管・処理される国は米国およびEU圏内（欧州経済領域）です。
            各事業者の個人情報保護水準は各社のプライバシーポリシー・認証（SOC2、GDPR 等）を参照してください。
          </p>
        </section>

        <section id="ai-processing" className="scroll-mt-24 space-y-3">
          <h2 className="text-base font-bold text-slate-900">4-2. AI機能のデータ処理（Gemini API）</h2>
          <p className="text-sm leading-7 text-slate-600">
            本サービスの生成AI機能は、Google LLC が提供する
            <strong>Gemini API（Google AI Studio）</strong>
            を利用しています。利用にあたり、以下の点をご了承ください。
          </p>
          <ul className="ml-4 space-y-1 text-sm text-slate-600">
            <li className="list-disc">
              <span className="font-semibold text-slate-700">モデル学習への利用条件</span>
              ：{AI_TRAINING}
            </li>
            <li className="list-disc">
              <span className="font-semibold text-slate-700">AI応答の保存とログの保持期間</span>
              ：{AI_RETENTION}ホスティング事業者のログはその事業者の設定に、Google側の処理ログは
              <a
                className="ml-0.5 underline hover:text-emerald-700"
                href="https://ai.google.dev/gemini-api/terms"
                target="_blank"
                rel="noopener noreferrer"
              >
                Gemini API 利用規約
              </a>
              に従って取り扱われます。
            </li>
            <li className="list-disc">
              <span className="font-semibold text-slate-700">個人情報・機密情報の入力禁止</span>
              ：氏名・住所・電話番号・メールアドレス・社員番号・健康情報、および顧客先・現場の機密情報は入力しないでください。
              入力された文章にこれらの情報が含まれる疑いを検知した場合に外部送信を止めますが、検知をすり抜ける可能性があるため、利用者による入力回避が前提です。
            </li>
            <li className="list-disc">
              <span className="font-semibold text-slate-700">越境移転</span>
              ：Gemini API の処理は米国およびその他の Google データセンターで行われます。
            </li>
            <li className="list-disc">
              <span className="font-semibold text-slate-700">出力の正確性</span>
              ：AIの応答は最新法令や個別事案を保証するものではなく、必ず一次資料（e-Gov、厚労省等）または専門家にご確認ください。
            </li>
          </ul>
          <p className="text-sm leading-7 text-slate-600">
            技術的なセキュリティ対策の詳細は
            <a className="underline hover:text-emerald-700" href="/security">セキュリティページ</a>
            をご参照ください。
          </p>
        </section>

        <section id="retention" className="scroll-mt-24 space-y-3">
          <h2 className="text-base font-bold text-slate-900">5. 保有期間</h2>
          <ul className="ml-4 space-y-1 text-sm text-slate-600">
            <li className="list-disc">購入監査情報：退会後も取引所有者を監査用の仮名IDへ置き換え、不正利用・重複購入の確認のため7年間保持します。完全に匿名化された情報という意味ではありません。</li>
            <li className="list-disc">会員の利用記録に含まれるAI応答は、記録作成から30日経過後の保守処理で削除対象になります。退会時の削除やキャッシュについては第4-2項をご覧ください。</li>
            <li className="list-disc">お問い合わせ情報：対応終了後 3 年間</li>
            {!PUBLIC_COMMERCE_PAUSED && (
              <li className="list-disc">業務自動化相談情報：受付が完了した場合、対応・契約管理のため対応終了後3年間。受付未完了またはdry-runでは本サイトの相談DBへ保存せず、正式受付として扱いません</li>
            )}
            <li className="list-disc">アクセスログ：Vercel のプラン・保持設定に従います。</li>
            <li className="list-disc">Cookie・ローカルストレージ：利用者の端末に保存。ブラウザ設定より削除可能</li>
            <li className="list-disc">メール通知の購読情報：解除後は配信停止状態として保持される場合があります。情報自体の削除はお問い合わせ窓口から請求できます</li>
          </ul>
        </section>

        <section id="cookies" className="scroll-mt-24 space-y-3">
          <h2 className="text-base font-bold text-slate-900">6. Cookie・ローカルストレージ</h2>
          <p className="text-sm leading-7 text-slate-600">
            本サービスは、表示設定・KYドラフト・地点選択などの利用者体験を維持するため、ブラウザのローカルストレージと Cookie を利用します。
            ブラウザ設定から無効化・削除が可能ですが、ログイン状態の維持や KY 用紙の一時保存など一部機能が利用できなくなる場合があります。
          </p>
          <p className="text-sm leading-7 text-slate-600">
            <span className="font-semibold text-slate-700">Cookie・ストレージの種類別の取扱い：</span>
          </p>
          <ul className="ml-4 space-y-1.5 text-sm text-slate-600">
            <li className="list-disc">
              <span className="font-semibold text-slate-700">必須（Essential）</span>
              ：認証セッション（NextAuth）、表示設定、KYドラフトの一時保存など、本サービスの基本機能維持に不可欠なもの。無効化するとサービスの利用に支障が生じます。
            </li>
            <li className="list-disc">
              <span className="font-semibold text-slate-700">分析（Analytics）</span>
              ：本サービスでは、利用傾向の把握および機能改善のため、環境変数
              <code className="mx-1 rounded bg-slate-100 px-1 text-xs text-slate-700">NEXT_PUBLIC_GA_MEASUREMENT_ID</code>
              が設定されている場合に Google Analytics 4（GA4）を導入することがあります。GA4 は利用者が任意 Cookie を許可した後にだけ読み込まれ、`_ga` 等の Cookie によりページ閲覧の統計情報（匿名化された利用者識別子、ページパス、滞在時間など）が Google LLC（米国）へ送信されます。当サイトが作成する閲覧イベントの URL からは検索語などを除き、共有元を示す所定の値だけを残します。検索・AI・アカウント等の機微な入力画面は計測対象外です。お問い合わせに関する計測では、同意後に限り、相談ボタンのクリックや受付完了を、用件などの大分類で集計します。お問い合わせ画面での送信操作と受付完了は同じタブに一時保持し、30分以内に計測対象ページを開いた場合に送信します。名前、メール、会社名、相談本文、受付番号および入力したツール名は送信しません。導入の有無は第6-2項の「現在の Cookie 利用状況」で確認できます。GA4 のデータ取扱いは
              <a className="ml-0.5 underline hover:text-emerald-700" href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google プライバシーポリシー</a>
              に従います。
            </li>
            <li className="list-disc">
              {/* 2026-12-12 確認
                  https://support.google.com/adsense/answer/7670312?hl=ja
                  https://support.google.com/adsense/answer/13554116?hl=ja
                  https://support.google.com/adsense/answer/10960768?hl=ja
                  https://policies.google.com/technologies/partner-sites?hl=ja */}
              <span className="font-semibold text-slate-700">広告（Google AdSense）</span>
              ：解説や事故事例、計算ツールなど一部の公開ページでは、当サイトの「許可する」を選ぶ前から広告スクリプトを読み込みます。
              日本などでは初期設定で、過去の閲覧情報などに基づくパーソナライズ広告が表示される場合があります。
              欧州経済領域（EEA）・英国・スイスの利用者にパーソナライズ広告を配信する場合、Google は Google 認定の同意管理ツール（CMP）の使用を求めています。同意画面が表示された場合は、そこで広告に関する設定を選択してください。
              <a className="underline" href="https://support.google.com/adsense/answer/13554116?hl=ja">Google の同意管理要件</a>（2026年12月12日確認）。

              Google にページの URL や IP アドレスなどが送信され、Google が Cookie を読み書きすることがあります。詳しくは
              <a className="ml-0.5 underline hover:text-emerald-700" href="https://policies.google.com/technologies/partner-sites?hl=ja" target="_blank" rel="noopener noreferrer">Google によるパートナーサイトの情報利用</a>
              をご覧ください。
            </li>
            <li className="list-disc">
              <span className="font-semibold text-slate-700">アフィリエイトリンク</span>
              ：Amazon・楽天等の商品リンクから遷移した先では、各事業者のポリシーに基づき Cookie が設定される場合があります。リンク先の Cookie は本サービスの管理外です。
            </li>
            <li className="list-disc">
              <span className="font-semibold text-slate-700">匿名Web Vitals（RUM）</span>
              ：送信先、30日以下の保持期間、データ処理条件、本番レート制御が確認・設定された場合だけ、任意計測への同意後にページ種別、指標名、値、評価、遷移種別、端末・接続の大分類、ビルド識別子、セッション中だけ使う無作為bucketを送信します。完全URL、クエリ、氏名、メール、会社名、相談・健康・KY・化学物質・AI質問の本文、利用者ID、記録IDは送りません。Preview、機微な入力ルート、DNT/GPC有効時、設定未完了時は送信しません。有効時の保存先は既存のserver-side Postgresで、期限切れデータは日次で削除します。
            </li>
          </ul>
          <p className="text-sm leading-7 text-slate-600">
            <span className="font-semibold text-slate-700">アクセス解析と広告のパーソナライズを止めるには：</span>
            本ページなどの画面左下の「Cookie設定」を開き、「拒否する」を選ぶと、アクセス解析への同意を撤回できます。
            同じブラウザで開いている当サイトの別タブにも、設定変更を受け取った時点で反映します。休止中のタブでは反映が遅れることがあります。
            当サイトから削除できる Google の対象 Cookie は削除します。第三者ドメインの Cookie はブラウザの設定から削除・ブロックしてください。GA4 の計測は
            <a className="ml-0.5 underline hover:text-emerald-700" href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener noreferrer">Google アナリティクス オプトアウト アドオン</a>
            の導入でも無効化できます。
          </p>
          <p className="text-sm leading-7 text-slate-600">
            Google のパーソナライズド広告は
            <a className="ml-0.5 underline hover:text-emerald-700" href="https://adssettings.google.com/" target="_blank" rel="noopener noreferrer">Google の広告設定</a>
            で無効にできます。その他の第三者配信事業者については、各事業者の設定、または
            <a className="ml-0.5 underline hover:text-emerald-700" href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer">第三者広告のオプトアウト（AboutAds）</a>
            で対応する事業者の設定を変更できます。パーソナライズを無効にしても、広告表示や効果測定等に使う Cookie がすべて停止するわけではありません。
          </p>
          <p className="text-sm leading-7 text-slate-600">
            <span className="font-semibold text-slate-700">データに関するご請求：</span>
            分析・広告 Cookie の利用範囲・送信先・オプトアウト手段は本ポリシーに記載しています。適用される法令に基づく開示・訂正・削除・処理停止等のご請求は
            <a className="underline hover:text-emerald-700" href="/contact?category=other">お問い合わせフォーム</a>
            よりお寄せいただけます。
          </p>
          <p className="text-sm leading-7 text-slate-600">
            <span className="font-semibold text-slate-700">同意管理バナーについて：</span>
            アクセス解析と匿名Web Vitals計測は「許可する」を選んだ後に限ります。「閉じる」だけでは許可になりません。
            許可・拒否の選択はこのブラウザのローカルストレージに保存し、「Cookie設定」から変更できます。
            「拒否する」を選んだ場合や、DNT（Do Not Track）または GPC（Global Privacy Control）を検出した場合は、任意の計測を停止し、以後の広告リクエストには非パーソナライズを指定します。
            広告スクリプトの読み込みや広告の表示は続きます。非パーソナライズ広告でも、広告の表示回数の制限や集計に Cookie が使われる場合があります。
            拒否しても必須機能は利用できます。サイネージ、AIチャット、アカウントなどの画面は広告の対象外です。
          </p>
        </section>

        <section id="cookie-status" className="scroll-mt-24 space-y-3">
          <h2 className="text-base font-bold text-slate-900">6-2. 現在の Cookie 利用状況（動的表示）</h2>
          <PrivacyCookieStatus />
        </section>

        <section id="requests" className="scroll-mt-24 space-y-3">
          <h2 className="text-base font-bold text-slate-900">7. 開示・訂正・利用停止等のご請求</h2>
          <p className="text-sm leading-7 text-slate-600">
            ご自身の保有個人データについて、開示を請求できます。内容が事実と異なる場合は、訂正・追加・削除を請求できます。
            利用目的の通知、利用停止・消去、第三者提供の停止なども含め、手続きごとに法令上の条件があります。
            ご請求の際は、対象のサービスと希望する手続きを
            <a className="underline hover:text-emerald-700" href="/contact?category=other">お問い合わせフォーム</a>
            の「その他」にご記入ください。
          </p>
          <p className="text-sm leading-7 text-slate-600">
            <a className="underline hover:text-emerald-700" href="https://www.ppc.go.jp/personalinfo/legal/guidelines_tsusoku/">個人情報保護委員会「個人情報の保護に関する法律についてのガイドライン（通則編）」</a>
            （<time dateTime="2026-12-12">2026年12月12日</time>確認）
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-bold text-slate-900">8. 未成年者の情報</h2>
          <p className="text-sm leading-7 text-slate-600">
            本サービスは事業者向けに提供しています。未成年者は保護者の同意を得たうえでご利用ください。
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-bold text-slate-900">9. セキュリティ</h2>
          <p className="text-sm leading-7 text-slate-600">
            通信はすべて HTTPS（TLS）により暗号化されています。アクセス権限の最小化、脆弱性情報の定期的な確認、依存ライブラリの更新を行っています。万が一の漏えい等事案が発生した場合は、個人情報保護委員会への報告および本人への通知を法令に従って行います。
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-bold text-slate-900">10. ポリシーの変更</h2>
          <p className="text-sm leading-7 text-slate-600">
            本ポリシーは、法令の改正、サービス内容の変更等により、必要に応じて改定することがあります。
            重要な変更を行う場合は本ページおよびサービス内で告知します。改定後の本ポリシーは、本ページに掲載した時点から効力を生じます。
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-bold text-slate-900">11. お問い合わせ窓口</h2>
          <p className="text-sm leading-7 text-slate-600">
            本ポリシーに関するご質問・ご請求は、
            <a className="underline hover:text-emerald-700" href="/contact?category=other">お問い合わせフォーム</a>
            よりご連絡ください。
          </p>
        </section>
        <section id="ky-photo" className="space-y-3">
          <h2 className="text-base font-bold text-slate-900">写真からKYの記録</h2>
          <p className="text-sm leading-7 text-slate-600">危険と対策の候補を作るため、「危険を探す」を押すと、入力した説明と天気をGoogleのGeminiに送ります。写真を使う場合は、端末で顔を自動で探してぼかし、ぼかしを確かめてもらってから送ります（自動では見落とすことがあるため、指でなぞってぼかせます）。位置情報は消してから送ります。解析処理では写真を当サイトのサーバーに保存しません。参加者の名前・顔写真・サインは参加確認用で、AIには送りません。</p>
          <p className="text-sm leading-7 text-slate-600">作成中の下書きは写真や参加者情報を含めて端末に保存します。最後の保存から24時間を過ぎた下書きは、次の読み込み時に削除します。
            完成した記録は端末に保存するか、初回の同意を得て{!PUBLIC_COMMERCE_PAUSED && "Proの"}クラウドの非公開領域に保存します。
            記録の保存期間は作成から3年です。期限切れの記録は、端末では記録や一覧の読み込み時に、クラウドでは保守処理で削除します。
            {PUBLIC_COMMERCE_PAUSED
              ? "アプリの購読期間が終了した場合、終了時までにクラウドに保存した記録は、終了から90日経過後の保守処理でも削除対象になります。"
              : "Proの購読期間終了後90日間は期限内の保存済みPDFを取り出せます。90日経過後の保守処理でクラウドの記録を削除します。"}
            退会したときは、クラウドの記録をすべて消します。「保存した記録」の「削除」で、写真とサインを含む記録を{!PUBLIC_COMMERCE_PAUSED && "、料金プランに関係なく"}いつでも消せます。次の入力に使うため、端末には前回の作業内容や参加者・確認者の名前も残ります。共有端末では端末を使う人がこれらを見られます。</p>
        </section>
        <section id="ios-app" className="scroll-mt-24 space-y-3">
          <h2 className="text-base font-bold text-slate-900">iOSアプリのデータ処理</h2>
          <p className="text-sm leading-7 text-slate-600">ログイン資格情報は端末のKeychain、表示設定等は端末ストレージに保存します。Apple・GoogleのログインとRevenueCatの購入処理に会員対応IDを使用します。{!PUBLIC_COMMERCE_PAUSED && "退会時、ウェブ購読は現在の支払い期間の終了日に解約します。"}App Storeの購読は先にApp Storeで解約してください。Apple、{!PUBLIC_COMMERCE_PAUSED && "Stripe、"}RevenueCat側に残る購入記録は各社の方針に従い、本サービスの退会だけで同時に削除されるものではありません。外部事業者側のデータ削除についてはお問い合わせ窓口で受け付けます。</p>
        </section>
    </PageContainer>
  );
}
