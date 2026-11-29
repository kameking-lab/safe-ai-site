/** Store diagnostics stay in the error object; the screen shows the next action. */
export class StoreError extends Error {
  constructor(code: string, readonly detail = '') { super(code); this.name = 'StoreError'; }
}
export const purchaseAccountConflictMessage='この購入は別のアカウントで使用中です。購入時のApple Accountを確認し、Pro画面の「購入を復元」をお試しください。';
const MESSAGES: Record<string, string> = {
  '3': '端末の購入制限を確認してください。',
  '10': '通信環境を確認してもう一度お試しください。',
  '15': '少し待ってからもう一度お試しください。',
  '35': '通信環境を確認してもう一度お試しください。',
  '7': purchaseAccountConflictMessage,
  '13': purchaseAccountConflictMessage,
  PURCHASE_OWNED_BY_OTHER_ACCOUNT: purchaseAccountConflictMessage,
  STORE_PRODUCT_TIMEOUT: '少し待ってからもう一度お試しください。',
  STORE_NOT_OPENED: '通信エラーで購入を開始できませんでした。通信環境を確認してください。',
  STORE_RESERVATION_TIMEOUT: '購入の準備が時間内に完了しませんでした。通信環境を確認してください。',
};
export function describeStoreError(error: unknown): string {
  const e = error as { code?: unknown; message?: unknown } | null;
  const code = error instanceof StoreError ? error.message : String(e?.code ?? e?.message ?? '');
  return MESSAGES[code] ?? '少し待ってからもう一度お試しください。';
}
