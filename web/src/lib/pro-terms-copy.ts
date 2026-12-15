import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import { PRO_MONTHLY_PRICE_YEN } from "@/lib/pro-start";

export const MANAGEMENT_LABEL = PUBLIC_COMMERCE_PAUSED ? "解約・請求管理" : "プラン管理";

export const PRO_TERMS_COPY = {
  price: `ウェブの日本円価格は月額${PRO_MONTHLY_PRICE_YEN.toLocaleString("ja-JP")}円（税込）。アプリは購入時にApp Storeに表示される地域別の価格・通貨が適用されます。1か月ごとの自動更新。`,
  payment: "ウェブはクレジットカード等（Stripe）、アプリは App Store。申込時と毎月の更新日に請求します。",
  cancellation: `ウェブ購入はマイページの「${MANAGEMENT_LABEL}」、アプリ購入は iPhone の設定（Apple Account → サブスクリプション）からいつでも解約できます。解約後も支払済みの期間の終わりまで使えます。`,
  refund: "日割りの返金はありません。重複請求・誤請求や当方の障害で使えなかった場合は個別に確認して返金します。App Store での購入の返金は Apple の手続きによります。",
};
