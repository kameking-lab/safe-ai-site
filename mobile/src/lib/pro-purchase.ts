import { useSyncExternalStore } from 'react';
import { billing, isVerifiedPro } from './billing';
import { ensureSession } from './session';
import { describeStoreError,StoreError } from './store-errors';
import { StaleMemberResponseError } from './member-generation';

/**
 * 「月額980円で続ける」をアプリで押したときの流れ。途中に確認画面も登録も挟まない（App Store 5.1.1(v)）。
 * 未ログイン → 個人情報のないゲストとしてそのまま App Store の購入シートを開く。
 * ログイン済み → すぐ購入シート。購入後はサーバーで権利を確定し、元の画面のまま Pro になる。
 * あとからログインすると、ゲストの購入はその会員へ引き継がれ、ほかの端末やウェブでも使える。
 */
export type ProPurchaseResult = { state: 'pro' | 'pending' | 'error'; message: string };
const PENDING_TEXT: Record<string, string> = {
  STORE_CANCELLED: '購入をキャンセルしました。',
  PRO_SALES_PAUSED: '今月のPro新規受付は終了しました。来月1日に再開します。',
  STORE_DEFERRED: 'App Storeの承認をお待ちください。',
  STORE_UNKNOWN: '購入結果を確認できませんでした。購入を復元すると確認できます。',
  STORE_NOT_OPENED: 'もう一度お試しください。',
  ALREADY_SUBSCRIBED: 'すでに Pro です。',
  PURCHASE_PENDING: '購入手続きが保留中です。時間をおいて再試行してください。',
  PURCHASE_REVIEW_REQUIRED: '購入手続きが保留中です。購入を復元すると確認できます。',
  ENTITLEMENT_SYNC_PENDING: '契約状況を確認できませんでした。時間をおいて再試行してください。',
  BILLING_RECONCILE_UNAVAILABLE: '契約状況を確認できませんでした。通信環境を確認してください。',
  UNAUTHORIZED: '購入用の接続が切れました。再試行してください。',
};
const catalogErrors=new Set(['BILLING_NOT_CONFIGURED','SDK_NOT_CONFIGURED','NO_PACKAGES','PRODUCT_MISMATCH','STORE_PRODUCT_TIMEOUT','STORE_CATALOG_UNAVAILABLE']);
const SESSION_FAILED = '購入を始められませんでした。通信を確認して、もう一度お試しください。';
export const preparingPurchaseLabel='購入を準備中…';
const idle: { busy:boolean; result:ProPurchaseResult|null }={busy:false,result:null};
let status=idle;
const listeners=new Set<()=>void>();
const getStatus=()=>status;
const subscribe=(listener:()=>void)=>{listeners.add(listener);return ()=>{listeners.delete(listener);};};
function publish(next:typeof status){
  status=next;
  for(const listener of listeners)listener();
}
export function useProPurchase(){
  const current=useSyncExternalStore(subscribe,getStatus,()=>idle);
  return {...current,retry:!!current.result&&current.result.state!=='pro'};
}
export function clearProPurchase(){
  if(!status.busy)publish(idle);
}

export async function startProPurchase(): Promise<ProPurchaseResult> {
  if(status.busy)return {state:'pending',message:preparingPurchaseLabel};
  publish({busy:true,result:null});
  const result=await performPurchase();
  publish({busy:false,result});
  return result;
}
async function performPurchase():Promise<ProPurchaseResult>{
  try {
    const configWork=billing.config();
    void configWork.catch(()=>{});
    try { await ensureSession(); } catch { return { state: 'error', message: SESSION_FAILED }; }
    const config = await configWork;
    const member = await billing.purchase(config);
    window.dispatchEvent(new Event('anzen-usage-changed'));
    if (isVerifiedPro(member)) return { state: 'pro', message: 'Pro になりました。そのまま続けて使えます。' };
    return { state: 'pending', message: PENDING_TEXT.STORE_UNKNOWN };
  } catch (error) {
    if(error instanceof StaleMemberResponseError)return {state:'error',message:PENDING_TEXT.UNAUTHORIZED};
    const code = error instanceof Error ? error.message : '';
    if(error instanceof StoreError)return {state:'error',message:catalogErrors.has(code)?'App Storeの商品情報を取得できませんでした。':describeStoreError(error)};
    if (code in PENDING_TEXT) return { state: code === 'ALREADY_SUBSCRIBED' ? 'pro' : 'pending', message: PENDING_TEXT[code] };
    return { state: 'error', message: describeStoreError(error) };
  }
}

/** 「購入を復元」もログインなしで行える。セッションがなければゲストを作ってから復元する。 */
export async function restoreProPurchases() {
  await ensureSession();
  return billing.restore(await billing.config());
}
