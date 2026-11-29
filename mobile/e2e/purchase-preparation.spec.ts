import { test,expect } from './fixtures';
import { installGuestStore } from './guest-store';
import { installNativeTestBridge } from './native-test-bridge';
import { capability } from '../tests/fixtures';

const site='https://www.anzen-ai-portal.jp';
const headers={
  'Access-Control-Allow-Origin':'http://127.0.0.1:3213',
  'Access-Control-Allow-Credentials':'true',
  'Access-Control-Allow-Headers':'content-type,authorization,x-anzen-native,x-operation-id',
};
const intentId='88888888-2222-4222-8222-222222222222';

test.beforeEach(async({context})=>{
  await context.route('https://**/*',route=>route.abort());
  await installNativeTestBridge(context,false,true);
});

for(const path of ['/account/','/notifications/','/portal/','/chatbot/']){
  test(`shows preparation, deduplicates taps and retries cancellation from ${path}`,async({context,page})=>{
    const store=await installGuestStore(context);
    store.cancelNextPurchase();
    await context.route(site+'/api/mobile/v1/capabilities',route=>{
      const cap=capability();
      if(path==='/portal/'){
        cap.upgrade=true;
        const quota=cap.features.law_chat.quota;
        quota.used=quota.limit;
        quota.remaining=0;
      }
      return route.fulfill({headers,json:cap});
    });
    await context.route(site+'/api/chatbot/stream',route=>{
      if(route.request().method()==='OPTIONS')return route.fulfill({headers,status:204});
      return route.fulfill({headers,status:429,json:{error:{code:'DAILY_LIMIT_REACHED',upgrade:true,message:'今日の無料回数はここまでです。'}}});
    });
    let release!:()=>void;
    const held=new Promise<void>(resolve=>{release=resolve;});
    const attempts:string[]=[];
    await context.route(site+'/api/billing/purchase-intents',async route=>{
      if(route.request().method()==='OPTIONS')return route.fulfill({headers,status:204});
      const body=route.request().postDataJSON();
      attempts.push(body.attemptId);
      if(attempts.length===1)await held;
      return route.fulfill({headers,json:{id:intentId,...body}});
    });

    await page.goto(path);
    if(path==='/portal/')await page.getByRole('button',{name:'AI確認',exact:true}).click();
    if(path==='/chatbot/'){
      await page.getByRole('textbox',{name:'質問入力'}).fill('作業前に安全確認する条件は？');
      await page.getByRole('button',{name:'送信',exact:true}).click();
    }
    const button=page.getByRole('button',{name:/Proにする|月額.*で続ける/});
    await expect(button).toContainText('$6.99');
    await button.click();
    const preparing=page.getByRole('button',{name:'購入を準備中…',exact:true});
    await expect(preparing).toBeVisible();
    await preparing.click();
    await expect.poll(()=>attempts.length).toBe(1);
    expect(store.actions).toEqual([]);
    release();
    await expect(page.getByRole('status').filter({hasText:'購入をキャンセルしました。'})).toBeVisible();
    const retry=page.getByRole('button',{name:'再試行',exact:true});
    await expect(retry).toBeEnabled();
    await retry.click();
    await expect.poll(store.paid).toBe(true);
    expect(new Set(attempts).size).toBe(2);
    expect(store.actions).toEqual(['purchasePackage','purchasePackage']);
    expect(store.guests()).toBe(1);
    expect(new URL(page.url()).pathname).toBe(path);
  });
}

test('shows timeout, lost response and server hold before allowing a successful retry',async({context,page})=>{
  const store=await installGuestStore(context);
  const attempts:string[]=[];
  const reports:string[]=[];
  let release!:()=>void;
  const held=new Promise<void>(resolve=>{release=resolve;});
  await context.route(site+'/api/billing/purchase-intents',async route=>{
    if(route.request().method()==='OPTIONS')return route.fulfill({headers,status:204});
    const body=route.request().postDataJSON();
    attempts.push(body.attemptId);
    const attempt=attempts.length;
    if(attempt===1)await held;
    if(attempt===2)return route.abort('failed');
    if(attempt===3)return route.fulfill({headers,status:409,json:{error:{code:'PURCHASE_PENDING'}}});
    return route.fulfill({headers,json:{id:intentId,...body}});
  });
  await context.route(site+'/api/billing/store-outcome',route=>{
    if(route.request().method()==='POST'){
      const {attemptId,outcome}=route.request().postDataJSON();
      expect(outcome).toBe('not_opened');
      reports.push(attemptId);
    }
    return route.fallback();
  });
  await page.goto('/account/');
  await page.getByRole('button',{name:'Proにする（月額$6.99）',exact:true}).click();
  await expect(page.getByRole('button',{name:'購入を準備中…',exact:true})).toBeVisible();
  await expect.poll(()=>attempts.length).toBe(1);
  await expect.poll(()=>reports[0]).toBe(attempts[0]);
  const retry=page.getByRole('button',{name:'再試行',exact:true});
  await expect(retry).toBeEnabled();
  await expect(page.getByRole('status').filter({hasText:'購入の準備が時間内に完了しませんでした。'})).toBeVisible();
  const late=page.waitForResponse(response=>response.url()===site+'/api/billing/purchase-intents'&&response.request().method()==='POST');
  release();
  await (await late).finished();
  expect(store.actions).toEqual([]);

  await retry.click();
  await expect(page.getByRole('status').filter({hasText:'通信エラーで購入を開始できませんでした。'})).toBeVisible();
  await expect.poll(()=>reports.includes(attempts[1])).toBe(true);
  expect(store.actions).toEqual([]);
  await retry.click();
  await expect(page.getByRole('status').filter({hasText:'購入手続きが保留中です。'})).toBeVisible();
  await expect(retry).toBeEnabled();
  expect(store.actions).toEqual([]);
  await retry.click();
  await expect(page.getByText('Pro 利用中',{exact:true})).toBeVisible();
  expect(store.actions).toEqual(['purchasePackage']);
  expect(new Set(attempts).size).toBe(4);
});
