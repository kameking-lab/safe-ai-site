import { beforeEach,describe,expect,it,vi } from 'vitest';
const preferences=vi.hoisted(()=>new Map<string,string>());
vi.mock('@capacitor/preferences',()=>({Preferences:{get:async({key}:{key:string})=>({value:preferences.get(key)??null}),set:async({key,value}:{key:string;value:string})=>{preferences.set(key,value);},remove:async({key}:{key:string})=>{preferences.delete(key);}}}));
beforeEach(()=>preferences.clear());
import type { PurchasesPackage } from '@revenuecat/purchases-capacitor';
import { BillingController,isVerifiedPro,canResumeApplePurchase,type BillingConfig } from '../src/lib/billing';
import product from '@/lib/mobile/product-policy.json';
import { invalidateMemberReads, StaleMemberResponseError } from '../src/lib/member-generation';
import * as session from '../src/lib/session';
const appUserId='88888888-1111-4111-8111-111111111111';const intentId='88888888-2222-4222-8222-222222222222';
const free=()=>({plan:'free',source:null,syncState:'verified',expiresAt:null,appUserId,verifiedAt:new Date().toISOString(),limits:product.limits.free,purchasePending:false,purchaseIntentId:null});
const pro=()=>({...free(),plan:'pro',source:'stripe',expiresAt:new Date(Date.now()+86400000).toISOString(),limits:product.limits.pro});
const config:BillingConfig={ready:true,publicKey:'appl_mock_public_sdk',productId:'jp.anzenaiportal.pro.monthly',offeringId:'mock_offering',policy:product,login:{apple:true,google:true},terms:'https://example.test/terms',privacy:'https://example.test/privacy',manage:'https://apps.apple.com/account/subscriptions'};
function setup(options:{atomic?:boolean;paid?:boolean;syncPending?:boolean;cancelled?:boolean;storePending?:boolean;unknown?:boolean;cancelFlagOnly?:boolean;startOffline?:boolean;startPaused?:boolean;wrongPrice?:boolean;usd?:boolean;switchAccount?:boolean;pendingStage?:string}={}){
  let reserved=!!options.pendingStage;let reads=0;let stage=options.pendingStage??'prepared';
  const send=vi.fn<typeof session.siteApi>(async(path,_body)=>{
    if(path==='/api/billing/store-started')stage='store_started';
    if(path==='/api/billing/store-outcome'){
      stage=(_body as {outcome:string}).outcome==='deferred'?'store_deferred':'store_cancelled_reported';
      return {...free(),purchasePending:true,purchaseIntentId:intentId,purchaseSource:'app_store',purchaseStage:stage};
    }
    if(path==='/api/billing/store-started'&&options.startOffline)throw new Error('offline');
    if(path==='/api/billing/store-started'&&options.startPaused)throw new Error('PRO_SALES_PAUSED');
    if(path==='/api/me/entitlements'){reads++;return options.paid?pro():{...free(),syncState:options.syncPending?'pending':'verified',...(reserved?{purchasePending:true,purchaseIntentId:intentId,purchaseSource:'app_store',purchaseStage:stage}:{}),...(options.switchAccount&&reads>1?{appUserId:'other-member-id-value'}:{})};}
    if(path==='/api/billing/purchase-intents'){
      reserved=true;
      if(options.atomic){
        if(options.startOffline)throw new Error('offline');if(options.startPaused)throw new Error('PRO_SALES_PAUSED');if(options.switchAccount)throw new Error('ENTITLEMENT_SYNC_PENDING');
        stage='store_started';return {id:intentId,appUserId,attemptId:(_body as {attemptId:string}).attemptId};
      }
      return {id:intentId};
    }
    if(path==='/api/billing/reconcile')return {...free(),purchasePending:true,purchaseIntentId:intentId};
    return {};
  });
  const packageFixture={identifier:'mock_package',packageType:'MONTHLY',product:{identifier:'jp.anzenaiportal.pro.monthly',price:options.usd?5.99:options.wrongPrice?981:product.monthlyPrice,priceString:options.usd?'$5.99':'¥980',currencyCode:options.usd?'USD':'JPY',subscriptionPeriod:'P1M'}} as unknown as PurchasesPackage;
  const sdk={isConfigured:vi.fn(async()=>({isConfigured:true})),configure:vi.fn(async()=>{}),logIn:vi.fn(async()=>({}) as never),logOut:vi.fn(async()=>({}) as never),invalidateCustomerInfoCache:vi.fn(async()=>{}),getCustomerInfo:vi.fn(async()=>({}) as never),getOfferings:vi.fn(async()=>({all:{mock_offering:{availablePackages:[packageFixture]}}}) as never),
    purchasePackage:vi.fn(async()=>{if(options.cancelled)throw {userCancelled:true,code:'1'};if(options.storePending)throw {code:'20'};if(options.cancelFlagOnly)throw {userCancelled:true};if(options.unknown)throw {code:'10'};return {customerInfo:{entitlements:{active:{anzen_pro:{isActive:true}}}}} as never;}),restorePurchases:vi.fn(async()=>({customerInfo:{entitlements:{active:{anzen_pro:{isActive:true}}}}}) as never)};
  return {send,sdk,controller:new BillingController(send,sdk,()=>true)};
}

it('purchases and restores under the bound anonymous ID, then logs in once and keeps verified Pro', async () => {
  const s = setup({ atomic: true });
  const alias = '$RCAnonymousID:' + 'a'.repeat(32);
  const guest = vi.spyOn(session, 'isGuestSession').mockResolvedValue(true);
  const original = s.send.getMockImplementation()!;
  let purchased = false;
  s.send.mockImplementation(async (path, body) => {
    if (path.endsWith('/billing/config')) return config;
    if (path === '/api/billing/reconcile') purchased = true;
    if (path === '/api/me/entitlements' || path === '/api/billing/reconcile') {
      return { ...(purchased ? { ...pro(), source: 'app_store' } : free()), appleGuestAppUserId: alias };
    }
    return original(path, body);
  });
  try {
    await s.controller.anonymousOffering(config);
    expect((await s.controller.purchase(config)).limits.law_chat).toBe(product.limits.pro.law_chat);
    expect(s.sdk.configure).toHaveBeenLastCalledWith({ apiKey: config.publicKey, appUserID: alias });
    expect(s.sdk.logIn).not.toHaveBeenCalled();
    expect((await s.controller.restore(config)).plan).toBe('pro');
    expect(s.sdk.restorePurchases).toHaveBeenCalledOnce();
    guest.mockResolvedValue(false);
    expect((await s.controller.recoverSession()).plan).toBe('pro');
    expect(s.sdk.logIn).toHaveBeenCalledExactlyOnceWith({ appUserID: appUserId });
    expect(s.sdk.restorePurchases).toHaveBeenCalledOnce();
  } finally {
    guest.mockRestore();
  }
});

it.each(['conflict', 'free', '7', '13'])('sends signed StoreKit evidence and publishes the grant when a fresh guest restore first reports %s', async (result) => {
  const { send, sdk } = setup();
  const alias = '$RCAnonymousID:' + 'a'.repeat(32);
  const restoredAlias = '$RCAnonymousID:' + 'b'.repeat(32);
  const signedTransaction = 'signed-storekit-transaction';
  const receipt = { currentPurchase: vi.fn(async () => ({ signedTransaction })) };
  const controller = new BillingController(send, sdk, () => true, receipt);
  const guest = vi.spyOn(session, 'isGuestSession').mockResolvedValue(true);
  try {
    send.mockImplementation(async path => {
      if (path === '/api/me/entitlements') return { ...free(), appleGuestAppUserId: alias };
      if (path === '/api/billing/reconcile') {
        if (result === 'conflict') throw new Error('PURCHASE_OWNED_BY_OTHER_ACCOUNT');
        return { ...free(), appleGuestAppUserId: alias };
      }
      if (path === '/api/mobile/v1/billing/restore-guest') {
        return { ...pro(), source: 'app_store', appleGuestAppUserId: restoredAlias };
      }
      throw new Error(`Unexpected request: ${path}`);
    });
    if (['7','13'].includes(result)) sdk.restorePurchases.mockRejectedValueOnce({code:result});
    const restored = await controller.restore(config);
    expect(sdk.restorePurchases).toHaveBeenCalledOnce();
    expect(receipt.currentPurchase).toHaveBeenCalledExactlyOnceWith({ productId: config.productId });
    expect(send).toHaveBeenLastCalledWith('/api/mobile/v1/billing/restore-guest', { appUserId, signedTransaction });
    expect(restored).toMatchObject({ plan: 'pro', source: 'app_store', appleGuestAppUserId: restoredAlias });
  } finally {
    guest.mockRestore();
  }
});

it('does not alias a late guest SDK configuration to an unrelated member', async () => {
  const s = setup();
  const guest = vi.spyOn(session, 'isGuestSession').mockResolvedValue(true);
  try {
    const member = await s.controller.entitlement();
    let finish!: () => void;
    s.sdk.configure.mockImplementationOnce(() => new Promise<void>(resolve => { finish = resolve; }));
    const work = s.controller.identify(config, { ...member, appleGuestAppUserId: '$RCAnonymousID:' + 'a'.repeat(32) });
    const rejected = expect(work).rejects.toBeInstanceOf(StaleMemberResponseError);
    await vi.waitFor(() => expect(finish).toBeTypeOf('function'));
    invalidateMemberReads();
    finish();
    await rejected;
    guest.mockResolvedValue(false);
    await s.controller.identify(config, member);
    expect(s.sdk.configure).toHaveBeenLastCalledWith({ apiKey: config.publicKey, appUserID: member.appUserId });
    expect(s.sdk.logIn).not.toHaveBeenCalled();
  } finally {
    guest.mockRestore();
  }
});

describe('membership response ordering',()=>{
  it('retries a failed read and pending rights silently before allowing one purchase',async()=>{
    vi.useFakeTimers();
    try{
      const s=setup({atomic:true});
      s.send.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({...free(),syncState:'pending'});
      const purchase=s.controller.purchase(config);
      await vi.advanceTimersByTimeAsync(2000);await purchase;
      expect(s.send.mock.calls.filter(([path])=>path==='/api/me/entitlements')).toHaveLength(3);
      expect(s.sdk.purchasePackage).toHaveBeenCalledTimes(1);
      expect(s.send.mock.calls.filter(([path])=>path==='/api/billing/purchase-intents')).toHaveLength(1);
    }finally{vi.useRealTimers();}
  });
  it('blocks unresolved rights after bounded retries without reserving or buying',async()=>{
    vi.useFakeTimers();
    try{
      const s=setup({atomic:true,syncPending:true});
      const check=expect(s.controller.purchase(config)).rejects.toThrow('ENTITLEMENT_SYNC_PENDING');
      await vi.advanceTimersByTimeAsync(2000);await check;
      expect(s.send.mock.calls).toHaveLength(3);expect(s.sdk.purchasePackage).not.toHaveBeenCalled();
    }finally{vi.useRealTimers();}
  });
  it('does not retry under a replaced member generation',async()=>{
    vi.useFakeTimers();
    try{
      const s=setup({syncPending:true});const check=expect(s.controller.entitlement()).rejects.toBeInstanceOf(StaleMemberResponseError);
      await vi.advanceTimersByTimeAsync(1);invalidateMemberReads();await vi.advanceTimersByTimeAsync(2000);await check;
      expect(s.send).toHaveBeenCalledTimes(1);
    }finally{vi.useRealTimers();}
  });
  for(const operation of ['entitlement','sync','refresh'] as const)it(`checks the generation again before publishing ${operation} in the next microtask`,async()=>{
    const s=setup();let release!:(value:ReturnType<typeof pro>)=>void;
    s.send.mockImplementationOnce(()=>new Promise(resolve=>{release=resolve;}));
    const events:unknown[]=[];vi.stubGlobal('window',{dispatchEvent:(event:CustomEvent)=>{events.push(event.detail);}});
    try{
      const pending=operation==='refresh'?s.controller.entitlement(false,true):s.controller[operation]();
      const rejected=expect(pending).rejects.toBeInstanceOf(StaleMemberResponseError);
      release(pro());queueMicrotask(()=>invalidateMemberReads());await rejected;expect(events).toEqual([]);
    }finally{vi.unstubAllGlobals();}
  });
  for(const operation of ['sync','purchase','restore','refresh'] as const)it(`discards a pre-${operation} free response after confirmed Pro`,async()=>{
    const s=setup({atomic:true});const original=s.send.getMockImplementation()!;
    let release!:(value:ReturnType<typeof free>)=>void;
    s.send.mockImplementationOnce(()=>new Promise(resolve=>{release=resolve;}));
    const old=s.controller.entitlement();const rejected=expect(old).rejects.toBeInstanceOf(StaleMemberResponseError);
    s.send.mockImplementation(async(path,body)=>path==='/api/billing/reconcile'||path.includes('refresh=1')?pro():original(path,body));
    const events:string[]=[];vi.stubGlobal('window',{dispatchEvent:(event:CustomEvent)=>{events.push(event.detail.plan);}});
    try{
      const result=operation==='refresh'?await s.controller.entitlement(false,true):operation==='sync'?await s.controller.sync():await s.controller[operation](config);
      expect(result.plan).toBe('pro');release(free());await rejected;
      expect(events.at(-1)).toBe('pro');expect(events.slice(events.lastIndexOf('pro')+1)).toEqual([]);
    }finally{vi.unstubAllGlobals();}
  });
  for(const operation of ['entitlement','sync'] as const)it(`does not return or publish late Pro from ${operation} after logout`,async()=>{
    const s=setup();let release!:(value:ReturnType<typeof pro>)=>void;
    s.send.mockImplementationOnce(()=>new Promise(resolve=>{release=resolve;}));
    const events:unknown[]=[];vi.stubGlobal('window',{dispatchEvent:(event:CustomEvent)=>{events.push(event.detail);}});
    try{
      const pending=s.controller[operation]();const rejected=expect(pending).rejects.toBeInstanceOf(StaleMemberResponseError);
      await s.controller.forget();release(pro());await rejected;expect(events).toEqual([]);
    }finally{vi.unstubAllGlobals();}
  });
  it('does not reconcile a purchase that finishes StoreKit after logout',async()=>{
    const s=setup({atomic:true});let release!:()=>void;
    s.sdk.purchasePackage.mockImplementationOnce(()=>new Promise(resolve=>{release=()=>resolve({} as never);}));
    const purchase=s.controller.purchase(config);const rejected=expect(purchase).rejects.toBeInstanceOf(StaleMemberResponseError);
    await vi.waitFor(()=>expect(release).toBeTypeOf('function'));invalidateMemberReads();release();await rejected;
    expect(s.send.mock.calls.some(([path])=>path==='/api/billing/reconcile')).toBe(false);
  });
  for(const operation of ['sync','refresh'] as const)it(`discards reads opened while ${operation} was awaiting server confirmation`,async()=>{
    const s=setup();let confirm!:(value:ReturnType<typeof pro>)=>void;let release!:(value:ReturnType<typeof free>)=>void;
    s.send.mockImplementation(async path=>path==='/api/me/entitlements'?new Promise(resolve=>{release=resolve;}):new Promise(resolve=>{confirm=resolve;}));
    const change=operation==='sync'?s.controller.sync():s.controller.entitlement(false,true);
    const during=s.controller.entitlement();const rejected=expect(during).rejects.toBeInstanceOf(StaleMemberResponseError);
    confirm(pro());expect((await change).plan).toBe('pro');release(free());await rejected;
  });
  it('discards a delayed outcome response after a newer reconciliation',async()=>{
    const s=setup({pendingStage:'store_started'});const report={id:intentId,attemptId:crypto.randomUUID(),outcome:'cancelled'};
    preferences.set(`anzen.apple-outcome.${encodeURIComponent(appUserId)}`,JSON.stringify(report));
    const original=s.send.getMockImplementation()!;let release!:(value:ReturnType<typeof free>)=>void;
    s.send.mockImplementation(async(path,body)=>path==='/api/billing/store-outcome'?new Promise(resolve=>{release=resolve;}):path==='/api/billing/reconcile'?pro():original(path,body));
    const old=s.controller.entitlement();const rejected=expect(old).rejects.toBeInstanceOf(StaleMemberResponseError);
    await vi.waitFor(()=>expect(release).toBeTypeOf('function'));expect((await s.controller.sync()).plan).toBe('pro');release(free());await rejected;
  });
});

describe('automatic membership recovery after login',()=>{
  it.each([false,true])('does not publish an old recovery result after newer rights while checking the session (was Pro: %s)',async wasPaid=>{
    const s=setup();let paid=wasPaid;let finishBinding!:(value:string)=>void;
    s.send.mockImplementation(async path=>path.endsWith('/billing/config')?config:paid?pro():free());
    const binding=vi.spyOn(session,'sessionBinding').mockResolvedValue('session-a');
    binding.mockResolvedValueOnce('session-a').mockResolvedValueOnce('session-a')
      .mockImplementationOnce(()=>new Promise(resolve=>{finishBinding=resolve;}));
    const recovered:string[]=[];
    vi.stubGlobal('window',{dispatchEvent:(event:CustomEvent)=>{if(event.type==='anzen-membership-recovered')recovered.push(event.detail.plan);}});
    try{
      const recovery=s.controller.recoverSession();
      await vi.waitFor(()=>expect(finishBinding).toBeTypeOf('function'));
      paid=!wasPaid;await s.controller.sync();finishBinding('session-a');
      const expectedPlan=paid?'pro':'free';
      expect((await recovery).plan).toBe(expectedPlan);
      expect(recovered).toEqual([expectedPlan]);
    }finally{binding.mockRestore();vi.unstubAllGlobals();}
  });
  it.each(['purchase','restore'] as const)('does not interrupt StoreKit when a delayed recovery starts after %s',async operation=>{
    const s=setup({atomic:true});const send=s.send.getMockImplementation()!;
    s.send.mockImplementation(async(path,body)=>path.endsWith('/billing/config')?config:send(path,body));
    let releaseBinding!:(value:string)=>void;let finishStore!:()=>void;
    const binding=vi.spyOn(session,'sessionBinding').mockResolvedValue('session-a');
    binding.mockImplementationOnce(()=>new Promise(resolve=>{releaseBinding=resolve;}));
    const store=operation==='purchase'?s.sdk.purchasePackage:s.sdk.restorePurchases;
    store.mockImplementationOnce(()=>new Promise(resolve=>{finishStore=()=>resolve({} as never);}));
    try{
      const recovering=s.controller.recoverSession();
      const purchase=s.controller[operation](config);
      const result=purchase.then(value=>({value,error:null}),error=>({value:null,error}));
      await vi.waitFor(()=>expect(finishStore).toBeTypeOf('function'));
      releaseBinding('session-a');await recovering;
      const reconciliationsBeforeFinish=s.send.mock.calls.filter(([path])=>path==='/api/billing/reconcile').length;
      finishStore();const completed=await result;
      expect(reconciliationsBeforeFinish).toBe(0);
      expect(completed.error).toBeNull();
      expect(store).toHaveBeenCalledOnce();
      expect(s.send.mock.calls.filter(([path])=>path==='/api/billing/reconcile')).toHaveLength(1);
    }finally{binding.mockRestore();}
  });
  it('rejects a second purchase from server Pro without waiting for store recovery',async()=>{
    const s=setup({atomic:true});let paid=false;let finishInfo!:()=>void;
    s.send.mockImplementation(async path=>{
      if(path.endsWith('/billing/config'))return config;
      if(path==='/api/billing/reconcile')paid=true;
      return paid?pro():free();
    });
    s.sdk.getCustomerInfo.mockImplementationOnce(()=>new Promise(resolve=>{finishInfo=()=>resolve({} as never);}));
    const recovery=s.controller.recoverSession();
    await vi.waitFor(()=>expect(finishInfo).toBeTypeOf('function'));
    paid=true;
    await expect(s.controller.purchase(config)).rejects.toThrow('ALREADY_SUBSCRIBED');
    finishInfo();await recovery;
    expect(s.sdk.purchasePackage).not.toHaveBeenCalled();
    expect(s.send.mock.calls.some(([path])=>path==='/api/billing/purchase-intents')).toBe(false);
  });
  it('coalesces concurrent recovery triggers into one server reconciliation',async()=>{
    const s=setup();s.send.mockImplementation(async path=>path.endsWith('/billing/config')?config:pro());
    const values=await Promise.all([s.controller.recoverSession(),s.controller.recoverSession(),s.controller.recoverSession()]);
    expect(values.every(value=>value.plan==='pro')).toBe(true);
    expect(s.send.mock.calls.filter(([path])=>path==='/api/billing/reconcile')).toHaveLength(1);
    expect(s.sdk.getCustomerInfo).toHaveBeenCalledOnce();
  });
  it('retries a valid same-session recovery invalidated by another membership refresh',async()=>{
    const s=setup();s.send.mockImplementation(async path=>path.endsWith('/billing/config')?config:pro());
    let release!:()=>void;s.sdk.getCustomerInfo.mockImplementationOnce(()=>new Promise(resolve=>{release=()=>resolve({} as never);}));
    const recovering=s.controller.recoverSession();await vi.waitFor(()=>expect(release).toBeTypeOf('function'));
    invalidateMemberReads();release();expect((await recovering).plan).toBe('pro');
    expect(s.sdk.getCustomerInfo).toHaveBeenCalledTimes(2);
  });
  it('discards delayed customerInfo from a replaced login before server reconciliation',async()=>{
    const s=setup();s.send.mockImplementation(async path=>path.endsWith('/billing/config')?config:free());
    const binding=vi.spyOn(session,'sessionBinding').mockResolvedValue('session-a');
    try{
      let release!:()=>void;s.sdk.getCustomerInfo.mockImplementationOnce(()=>new Promise(resolve=>{release=()=>resolve({} as never);}));
      const recovering=s.controller.recoverSession();const rejected=expect(recovering).rejects.toBeInstanceOf(StaleMemberResponseError);
      await vi.waitFor(()=>expect(release).toBeTypeOf('function'));binding.mockResolvedValue('session-b');invalidateMemberReads();release();await rejected;
      expect(s.send.mock.calls.filter(([path])=>path==='/api/billing/reconcile')).toHaveLength(0);
    }finally{binding.mockRestore();}
  });
  it('re-identifies the same member, fetches customer info, reconciles, then reads final server rights',async()=>{
    const s=setup();await s.controller.identify(config,await s.controller.entitlement());await s.controller.forget();
    const order:string[]=[];let paid=false;
    s.send.mockImplementation(async path=>{
      order.push(path);
      if(path.endsWith('/billing/config'))return config;
      if(path==='/api/billing/reconcile'){paid=true;return pro();}
      return paid?pro():free();
    });
    s.sdk.logIn.mockImplementation(async()=>{order.push('logIn');return {} as never;});
    const synced=Object.assign(s.sdk,{syncPurchases:vi.fn(async()=>{order.push('syncPurchases');})});
    s.sdk.getCustomerInfo.mockImplementation(async()=>{order.push('customerInfo');return {} as never;});
    const recovered=await s.controller.recoverSession();
    expect(recovered.plan).toBe('pro');expect(recovered.limits.law_chat).toBe(50);
    expect(order.indexOf('logIn')).toBeLessThan(order.indexOf('customerInfo'));
    expect(synced.syncPurchases).toHaveBeenCalledOnce();expect(order.indexOf('syncPurchases')).toBeLessThan(order.indexOf('/api/billing/reconcile'));
    expect(order.indexOf('customerInfo')).toBeLessThan(order.indexOf('/api/billing/reconcile'));
    expect(order.at(-1)).toBe('/api/billing/reconcile');
    expect(s.sdk.restorePurchases).not.toHaveBeenCalled();expect(s.sdk.purchasePackage).not.toHaveBeenCalled();
  });
  it('never grants the previous owner from cached SDK customerInfo on a different member',async()=>{
    const s=setup();await s.controller.identify(config,await s.controller.entitlement());await s.controller.forget();
    const other={...free(),appUserId:'another-member-identifier'};
    s.send.mockImplementation(async path=>path.endsWith('/billing/config')?config:other);
    s.sdk.getCustomerInfo.mockResolvedValue({customerInfo:{entitlements:{active:{anzen_pro:{isActive:true}}}}} as never);
    expect((await s.controller.recoverSession()).plan).toBe('free');
    expect(s.sdk.logIn).toHaveBeenLastCalledWith({appUserID:other.appUserId});
    expect(s.sdk.purchasePackage).not.toHaveBeenCalled();
  });
  it.each(['7','13'])('surfaces SDK ownership conflict %s after reconciling the server without granting Pro',async code=>{
    const s=setup();s.send.mockImplementation(async path=>path.endsWith('/billing/config')?config:free());
    Object.assign(s.sdk,{syncPurchases:vi.fn(async()=>{throw {code};})});
    await expect(s.controller.recoverSession()).rejects.toThrow('PURCHASE_OWNED_BY_OTHER_ACCOUNT');
    expect(s.send).toHaveBeenCalledWith('/api/billing/reconcile',{appUserId});
    expect(s.sdk.purchasePackage).not.toHaveBeenCalled();
  });
});

it('queues a new StoreKit identity after background logout completes',async()=>{
  const s=setup();const member=await s.controller.entitlement();await s.controller.identify(config,member);
  let release!:()=>void;s.sdk.logOut.mockImplementationOnce(()=>new Promise(resolve=>{release=()=>resolve({} as never);}));
  const logout=s.controller.forget();const login=s.controller.identify(config,{...member,appUserId:'another-member-identifier'});
  await vi.waitFor(()=>expect(s.sdk.logOut).toHaveBeenCalledOnce());expect(s.sdk.logIn).not.toHaveBeenCalled();
  release();await Promise.all([logout,login]);expect(s.sdk.logIn).toHaveBeenLastCalledWith({appUserID:'another-member-identifier'});
});
it('re-identifies even the same member after an ambiguous SDK logout failure',async()=>{
  const s=setup();const member=await s.controller.entitlement();await s.controller.identify(config,member);
  s.sdk.logOut.mockRejectedValueOnce(new Error('offline'));await expect(s.controller.forget()).rejects.toThrow('offline');
  await s.controller.identify(config,member);expect(s.sdk.logIn).toHaveBeenCalledWith({appUserID:member.appUserId});
});
describe('iOS IAP uses server rights before StoreKit',()=>{
  it('publishes the final server rights recovered by a durable outcome report',async()=>{
    const dispatchEvent=vi.fn();vi.stubGlobal('window',{dispatchEvent});
    try{
      const s=setup();const original=s.send.getMockImplementation()!;
      preferences.set(`anzen.apple-outcome.${appUserId}`,JSON.stringify({attemptId:crypto.randomUUID(),outcome:'not_opened'}));
      s.send.mockImplementation(async(path,body)=>path==='/api/billing/store-outcome'?pro():original(path,body));
      expect((await s.controller.entitlement()).plan).toBe('pro');
      expect(dispatchEvent.mock.calls.map(([event])=>event.detail.plan)).toEqual(['free','pro']);
    }finally{vi.unstubAllGlobals();}
  });
  it('coalesces the failed-start report with an immediate account refresh and permits retry',async()=>{
    const s=setup({atomic:true,startOffline:true});
    const original=s.send.getMockImplementation()!;
    let release!:()=>void;
    const pending=new Promise<void>(resolve=>{release=resolve;});
    s.send.mockImplementation(async(path,body)=>{if(path==='/api/billing/store-outcome')await pending;return original(path,body);});
    await expect(s.controller.purchase(config)).rejects.toThrow('STORE_NOT_OPENED');
    const refresh=s.controller.entitlement();
    await vi.waitFor(()=>expect(s.send.mock.calls.filter(c=>c[0]==='/api/me/entitlements')).toHaveLength(2));
    release();await refresh;
    expect(s.send.mock.calls.filter(c=>c[0]==='/api/billing/store-outcome')).toHaveLength(1);
    expect([...preferences.keys()].filter(key=>key.startsWith('anzen.apple-outcome.'))).toHaveLength(0);
    expect(s.sdk.purchasePackage).not.toHaveBeenCalled();
    s.send.mockImplementation(async(path,body)=>path==='/api/billing/purchase-intents'?{id:intentId,appUserId,attemptId:(body as {attemptId:string}).attemptId}:original(path,body));
    await s.controller.purchase(config);
    expect(s.sdk.purchasePackage).toHaveBeenCalledTimes(1);
  });
  it('permits another purchase after a cancelled StoreKit result using the same reservation',async()=>{
    const s=setup({cancelled:true});await expect(s.controller.purchase(config)).rejects.toThrow('STORE_CANCELLED');
    s.sdk.purchasePackage.mockResolvedValueOnce({} as never);await s.controller.purchase(config);
    expect(s.sdk.purchasePackage).toHaveBeenCalledTimes(2);
    const attempts=s.send.mock.calls.filter(c=>c[0]==='/api/billing/store-started').map(c=>c[1]);
    expect(attempts).toEqual([expect.objectContaining({id:intentId,attemptId:expect.any(String)}),expect.objectContaining({id:intentId,attemptId:expect.any(String)})]);
    expect(attempts[0]).not.toEqual(attempts[1]);
  });
  it('replays a cancelled outcome after network loss and app restart, only for the same member',async()=>{
    const s=setup({cancelled:true});const original=s.send.getMockImplementation()!;let offline=true;
    s.send.mockImplementation(async(path,body)=>{if(path==='/api/billing/store-outcome'&&offline)throw new Error('offline');return original(path,body);});
    await expect(s.controller.purchase(config)).rejects.toThrow('STORE_CANCELLED');expect(preferences.size).toBe(1);
    const saved=JSON.parse([...preferences.values()][0]);expect(saved).toMatchObject({id:intentId,outcome:'cancelled',attemptId:expect.any(String)});
    offline=false;
    const another=setup({pendingStage:'store_started'});
    const differentSend=async(path:string,body?:unknown)=>({...await another.send(path,body) as object,appUserId:'another-member-identifier'});
    await new BillingController(differentSend,another.sdk,()=>true).entitlement();expect(preferences.size).toBe(1);
    const restarted=new BillingController(s.send,s.sdk,()=>true);
    const checked=await restarted.entitlement();expect(checked.purchaseStage).toBe('store_cancelled_reported');expect(preferences.size).toBe(0);
    expect(s.send).toHaveBeenCalledWith('/api/billing/store-outcome',saved);
    s.sdk.purchasePackage.mockResolvedValueOnce({} as never);await restarted.purchase(config);expect(s.sdk.purchasePackage).toHaveBeenCalledTimes(2);
  });
  it('keeps deferred approval and an in-flight purchase blocked',async()=>{
    for(const pendingStage of ['store_deferred','store_started']){
      const s=setup({pendingStage});expect(canResumeApplePurchase(await s.controller.entitlement())).toBe(false);
      const original=s.send.getMockImplementation()!;
      s.send.mockImplementation(async(path,body)=>{
        if(path==='/api/billing/purchase-intents')throw new Error('PURCHASE_PENDING');
        return original(path,body);
      });
      await expect(s.controller.purchase(config)).rejects.toThrow('PURCHASE_PENDING');expect(s.sdk.purchasePackage).not.toHaveBeenCalled();
      expect(s.send.mock.calls.some(([path])=>path==='/api/billing/purchase-intents')).toBe(pendingStage==='store_started');
    }
  });
  it('blocks only new sales during a budget pause and continues restoring existing purchases',async()=>{
    const s=setup();const paused={...config,salesPaused:true,salesMessage:'今月のPro新規受付は終了しました。来月1日に再開します。'};
    await expect(s.controller.purchase(paused)).rejects.toThrow('PRO_SALES_PAUSED');expect(s.sdk.purchasePackage).not.toHaveBeenCalled();
    await s.controller.restore(paused);expect(s.sdk.restorePurchases).toHaveBeenCalledTimes(1);
    const race=setup({startPaused:true});await expect(race.controller.purchase(config)).rejects.toThrow('PRO_SALES_PAUSED');expect(race.sdk.purchasePackage).not.toHaveBeenCalled();
  });
  it('never opens RevenueCat or a purchase sheet for an existing paid website member',async()=>{const s=setup({paid:true});await expect(s.controller.purchase(config)).rejects.toThrow('ALREADY_SUBSCRIBED');expect(s.sdk.configure).not.toHaveBeenCalled();expect(s.sdk.purchasePackage).not.toHaveBeenCalled();expect(s.send).toHaveBeenCalledTimes(1);});
  it('blocks unresolved rights, changed accounts and an incorrect product price',async()=>{
    for(const options of [{syncPending:true},{switchAccount:true},{wrongPrice:true}]){const s=setup(options);await expect(s.controller.purchase(config)).rejects.toThrow();expect(s.sdk.purchasePackage).not.toHaveBeenCalled();}
  });
  it('sells on a non-Japanese storefront (sandbox / App Review) at the price App Store shows',async()=>{const s=setup({usd:true});await s.controller.purchase(config);expect(s.sdk.purchasePackage).toHaveBeenCalledTimes(1);const p=await s.controller.offering(config,await s.controller.entitlement());expect(p.product.priceString).toBe('$5.99');});
  it('reserves on the server, purchases once, then trusts only the reconciliation result',async()=>{const s=setup();const result=await s.controller.purchase(config);expect(s.sdk.purchasePackage).toHaveBeenCalledTimes(1);expect(s.sdk.configure).toHaveBeenCalledWith({apiKey:'appl_mock_public_sdk',appUserID:appUserId});expect(result.plan).toBe('free');expect(result.purchasePending).toBe(true);expect(isVerifiedPro(result)).toBe(false);expect(s.send.mock.calls.map(c=>c[0])).toEqual(['/api/me/entitlements','/api/billing/purchase-intents','/api/me/entitlements','/api/billing/store-started','/api/billing/reconcile']);});
  it('distinguishes cancelled, deferred and unknown without authorizing release from client reports',async()=>{
    for(const [options,error,outcome] of [[{cancelled:true},'STORE_CANCELLED','cancelled'],[{storePending:true},'STORE_DEFERRED','deferred'],[{unknown:true},'STORE_UNKNOWN','unknown'],[{cancelFlagOnly:true},'STORE_UNKNOWN','unknown']] as const){
      const s=setup(options);await expect(s.controller.purchase(config)).rejects.toThrow(error);expect(s.send).toHaveBeenCalledWith('/api/billing/store-outcome',expect.objectContaining({id:intentId,outcome,attemptId:expect.any(String)}));expect(s.send.mock.calls.map(c=>c[0])).not.toContain('/api/billing/cancel-intent');
    }
  });
  it('reports pre-SDK network failure separately without waiting on another network request',async()=>{const s=setup({startOffline:true});await expect(s.controller.purchase(config)).rejects.toThrow('STORE_NOT_OPENED');expect(s.sdk.purchasePackage).not.toHaveBeenCalled();expect(s.send).not.toHaveBeenCalledWith('/api/billing/cancel-intent',expect.anything());await vi.waitFor(()=>expect(s.send).toHaveBeenCalledWith('/api/billing/store-outcome',expect.objectContaining({id:intentId,outcome:'not_opened',attemptId:expect.any(String)})));});
  it('opens StoreKit after one atomic preparation without another rights read or start request',async()=>{
    const s=setup({atomic:true});await s.controller.purchase(config);
    expect(s.send.mock.calls.map(c=>c[0])).toEqual(['/api/me/entitlements','/api/billing/purchase-intents','/api/billing/reconcile']);
    expect(s.send).toHaveBeenCalledWith('/api/billing/purchase-intents',{appUserId,attemptId:expect.any(String)},undefined,expect.any(AbortSignal));
    expect(s.sdk.purchasePackage).toHaveBeenCalledTimes(1);
  });
  it('refuses a different configured product before reserving or buying',async()=>{
    const s=setup({atomic:true});
    await expect(s.controller.purchase({...config,productId:'another.product'})).rejects.toThrow('PRODUCT_MISMATCH');
    expect(s.sdk.purchasePackage).not.toHaveBeenCalled();
    expect(s.send.mock.calls.some(([path])=>path==='/api/billing/purchase-intents')).toBe(false);
  });
  it.each(['configured','current','other'] as const)('selects the exact monthly product from %s even with a custom package name',async source=>{
    const s=setup({atomic:true});
    const selected={identifier:'custom-plan',packageType:'CUSTOM',product:{identifier:config.productId,priceString:'$5.99',currencyCode:'USD',subscriptionPeriod:'P1M'}};
    const valid={availablePackages:[selected]};
    const wrong={availablePackages:[{...selected,product:{...selected.product,subscriptionPeriod:'P1Y'}}]};
    s.sdk.getOfferings.mockResolvedValue({all:{mock_offering:source==='configured'?valid:wrong,extra:valid},current:source==='current'?valid:wrong} as never);
    await s.controller.purchase(config);
    expect(s.sdk.purchasePackage).toHaveBeenCalledExactlyOnceWith({aPackage:selected});
  });
  it.each([
    {packageType:'ANNUAL',period:'P1Y',price:'$5.99'},
    {packageType:'CUSTOM',period:null,price:'$5.99'},
    {packageType:'MONTHLY',period:'P1M',price:''},
  ])('never reserves an invalid fallback package ($packageType/$period/$price)',async item=>{
    const s=setup({atomic:true});
    const invalid={packageType:item.packageType,product:{identifier:config.productId,subscriptionPeriod:item.period,priceString:item.price,currencyCode:'USD'}};
    s.sdk.getOfferings.mockResolvedValue({all:{other:{availablePackages:[invalid]}},current:null} as never);
    await expect(s.controller.purchase(config)).rejects.toThrow('PRODUCT_MISMATCH');
    expect(s.sdk.getOfferings).toHaveBeenCalledTimes(2);
    expect(s.sdk.purchasePackage).not.toHaveBeenCalled();
    expect(s.send.mock.calls.some(([path])=>path==='/api/billing/purchase-intents')).toBe(false);
  });
  it('reports a configuration transport failure as a catalog error and retries on demand',async()=>{
    const s=setup();
    s.send.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(config);
    await expect(s.controller.config()).rejects.toThrow('BILLING_NOT_CONFIGURED');
    expect(await s.controller.config()).toMatchObject({ready:true});
    expect(s.sdk.purchasePackage).not.toHaveBeenCalled();
  });
  it('retries a temporary catalog error and sends a single purchase request',async()=>{
    const s=setup({atomic:true});
    s.sdk.getOfferings.mockRejectedValueOnce({code:'10'});
    await s.controller.purchase(config);
    expect(s.sdk.getOfferings).toHaveBeenCalledTimes(2);
    expect(s.sdk.purchasePackage).toHaveBeenCalledTimes(1);
  });
  it('rejects a non-Apple SDK key before calling the native bridge',async()=>{
    const s=setup();
    await expect(s.controller.anonymousOffering({...config,publicKey:'wrong-platform'})).rejects.toThrow('BILLING_NOT_CONFIGURED');
    expect(s.sdk.configure).not.toHaveBeenCalled();
    expect(s.sdk.getOfferings).not.toHaveBeenCalled();
  });
  it('only asks for products after native configuration is confirmed and recovers on the next lookup',async()=>{
    const s=setup();s.sdk.isConfigured.mockResolvedValueOnce({isConfigured:false});
    await expect(s.controller.anonymousOffering(config)).rejects.toThrow('SDK_NOT_CONFIGURED');
    expect(s.sdk.getOfferings).not.toHaveBeenCalled();
    await s.controller.anonymousOffering(config);
    expect(s.sdk.configure).toHaveBeenCalledTimes(2);
    expect(s.sdk.isConfigured.mock.invocationCallOrder[1]).toBeLessThan(s.sdk.getOfferings.mock.invocationCallOrder[0]);
  });
  it('deduplicates simultaneous SDK setup and reuses the warmed exact product',async()=>{
    const s=setup({atomic:true});const member=await s.controller.entitlement();
    await Promise.all([s.controller.offering(config,member),s.controller.offering(config,member)]);
    await s.controller.purchase(config);
    expect(s.sdk.configure).toHaveBeenCalledTimes(1);expect(s.sdk.getOfferings).toHaveBeenCalledTimes(1);
    expect(s.send.mock.calls.filter(([path])=>path==='/api/me/entitlements')).toHaveLength(1);
  });
  it('joins an in-flight config lookup and reuses the successful config',async()=>{
    const s=setup();
    s.send.mockResolvedValueOnce(config);
    const first=s.controller.config();
    expect(s.controller.config()).toBe(first);
    expect(await s.controller.config()).toBe(await first);
    expect(s.send).toHaveBeenCalledOnce();
  });
  it('times out at three seconds, ignores a late reservation response and buys on a fresh attempt',async()=>{
    vi.useFakeTimers();
    try{
      const s=setup({atomic:true});
      const original=s.send.getMockImplementation()!;
      let release!:()=>void;
      const delayed=new Promise<void>(resolve=>{release=resolve;});
      s.send.mockImplementationOnce(original).mockImplementationOnce(async(path,body)=>{
        await delayed;
        return original(path,body);
      });
      const failed=expect(s.controller.purchase(config)).rejects.toThrow('STORE_RESERVATION_TIMEOUT');
      await vi.advanceTimersByTimeAsync(0);
      const [,, ,signal]=s.send.mock.calls.find(([path])=>path==='/api/billing/purchase-intents')!;
      expect(signal?.aborted).toBe(false);
      await vi.advanceTimersByTimeAsync(2999);
      expect(signal?.aborted).toBe(false);
      expect(s.sdk.purchasePackage).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(1);
      await failed;
      expect(signal?.aborted).toBe(true);
      expect(s.send).toHaveBeenCalledWith('/api/billing/store-outcome',{attemptId:expect.any(String),outcome:'not_opened'});
      release();
      await vi.advanceTimersByTimeAsync(0);
      expect(s.sdk.purchasePackage).not.toHaveBeenCalled();
      await s.controller.purchase(config);
      expect(s.sdk.purchasePackage).toHaveBeenCalledOnce();
    }finally{vi.useRealTimers();}
  });
  it('does not replay a queued preparation outcome while another refresh overlaps the purchase',async()=>{
    const s=setup({atomic:true});const send=s.send.getMockImplementation()!;
    s.send.mockImplementation(async(path,body)=>{
      if(path==='/api/billing/purchase-intents'){
        await s.controller.entitlement();
        const member=await s.controller.entitlement();
        await expect(s.controller.offering(config,{...member,appUserId:'another-account-member-id'})).rejects.toThrow('PURCHASE_PENDING');
        expect(s.send.mock.calls.some(c=>c[0]==='/api/billing/store-outcome')).toBe(false);
      }
      return send(path,body);
    });
    await s.controller.purchase(config);expect(s.sdk.purchasePackage).toHaveBeenCalledTimes(1);expect(preferences.size).toBe(0);
  });
  it('retains the exact un-dispatched attempt durably if preparation and outcome responses are lost',async()=>{
    const s=setup({atomic:true,startOffline:true});const send=s.send.getMockImplementation()!;
    s.send.mockImplementation(async(path,body)=>{if(path==='/api/billing/store-outcome')throw new Error('offline');return send(path,body);});
    await expect(s.controller.purchase(config)).rejects.toThrow('STORE_NOT_OPENED');expect(s.sdk.purchasePackage).not.toHaveBeenCalled();
    const report=JSON.parse([...preferences.values()][0]);expect(report).toEqual({attemptId:expect.any(String),outcome:'not_opened'});
    const retry=setup();await retry.controller.entitlement();expect(retry.send).toHaveBeenCalledWith('/api/billing/store-outcome',report);expect(preferences.size).toBe(0);
  });
  it('blocks an atomic preparation with unresolved rights or a switched account',async()=>{
    for(const options of [{startPaused:true},{switchAccount:true},{startOffline:true}]){
      const s=setup({atomic:true,...options});await expect(s.controller.purchase(config)).rejects.toThrow();expect(s.sdk.purchasePackage).not.toHaveBeenCalled();
    }
  });
  it('restores through the SDK and rechecks the server rather than granting from customerInfo',async()=>{const s=setup();const result=await s.controller.restore(config);expect(s.sdk.restorePurchases).toHaveBeenCalledTimes(1);expect(result.plan).toBe('free');await s.controller.forget();expect(s.sdk.logOut).toHaveBeenCalledTimes(1);});
  it('does not allow an expired or stale Pro display',async()=>{const s=setup({paid:true});const result=await s.controller.entitlement();expect(isVerifiedPro(result)).toBe(true);expect(isVerifiedPro({...result,expiresAt:new Date(Date.now()-1).toISOString()})).toBe(false);expect(isVerifiedPro({...result,verifiedAt:new Date(Date.now()-300001).toISOString()})).toBe(false);});
  it('ends a stalled offering lookup and lets the next attempt fetch products again',async()=>{
    vi.useFakeTimers();
    try{
      const s=setup();const member=await s.controller.entitlement();s.sdk.getOfferings.mockImplementationOnce(()=>new Promise(()=>{}));
      const check=expect(s.controller.offering(config,member)).rejects.toThrow('STORE_PRODUCT_TIMEOUT');
      await vi.advanceTimersByTimeAsync(12000);await check;
      expect((await s.controller.offering(config,member)).product.identifier).toBe(config.productId);
      expect(s.sdk.getOfferings).toHaveBeenCalledTimes(2);expect(s.sdk.purchasePackage).not.toHaveBeenCalled();
    }finally{vi.useRealTimers();}
  });
});
describe('price before any session (App Store 3.1.2)',()=>{
  it('shows the App Store price with an anonymous SDK configuration, without a guest or any server call',async()=>{
    const s=setup();
    expect((await s.controller.anonymousOffering(config)).product.priceString).toBe('¥980');
    expect(s.sdk.configure).toHaveBeenCalledWith({apiKey:'appl_mock_public_sdk'});
    expect(s.sdk.logIn).not.toHaveBeenCalled();expect(s.send).not.toHaveBeenCalled();
    // An anonymous SDK user has nothing to log out.
    await s.controller.forget();expect(s.sdk.logOut).not.toHaveBeenCalled();
  });
  it('switches directly to an unlinked member after the anonymous price lookup',async()=>{
    const s=setup({atomic:true});
    await s.controller.anonymousOffering(config);
    const showPrice=vi.fn();
    await s.controller.purchase(config,showPrice);
    expect(s.sdk.configure).toHaveBeenCalledTimes(2);
    expect(s.sdk.configure).toHaveBeenLastCalledWith({apiKey:config.publicKey,appUserID:appUserId});
    expect(s.sdk.logIn).not.toHaveBeenCalled();
    expect(s.sdk.purchasePackage).toHaveBeenCalledTimes(1);
    expect(showPrice).toHaveBeenCalledExactlyOnceWith('¥980');
    expect(showPrice.mock.invocationCallOrder[0]).toBeLessThan(s.sdk.purchasePackage.mock.invocationCallOrder[0]);
    expect(s.sdk.configure.mock.invocationCallOrder[1]).toBeLessThan(s.sdk.purchasePackage.mock.invocationCallOrder[0]);
    // Logout releases the identified member again.
    await s.controller.forget();expect(s.sdk.logOut).toHaveBeenCalledTimes(1);
  });
});
describe('サイト側の変更で購入画面を止めない（App Review 2.1(b) 12/19 の再発防止）',()=>{
  it('サーバーが無料プランに Pro の上限や未知の項目を返しても、購入画面まで進む',async()=>{
    const s=setup({atomic:true});
    const base=s.send.getMockImplementation()!;
    s.send.mockImplementation(async(path,...rest)=>{
      const value=await base(path,...rest);
      if(path==='/api/me/entitlements')return {...(value as object),limits:{...product.limits.pro,ky_photo:5,voice_fix:3},source:'google_play',newField:true};
      return value;
    });
    await s.controller.purchase(config);
    expect(s.sdk.purchasePackage).toHaveBeenCalledTimes(1);
    expect((await s.controller.entitlement()).limits).toEqual(product.limits.free);
  });
  it('サーバーが上限を返さなくても、購入画面まで進む',async()=>{
    const s=setup({atomic:true});
    const base=s.send.getMockImplementation()!;
    s.send.mockImplementation(async(path,...rest)=>{
      const value=await base(path,...rest) as Record<string,unknown>;
      if(path==='/api/me/entitlements'){const {limits:_omit,...rest2}=value;return rest2;}
      return value;
    });
    await s.controller.purchase(config);
    expect(s.sdk.purchasePackage).toHaveBeenCalledTimes(1);
  });
  it('設定の表示用項目が欠けたり方針の値がずれていても、購入画面まで進む',async()=>{
    const s=setup({atomic:true});
    const {login:_l,terms:_t,...partial}=config;
    const base=s.send.getMockImplementation()!;
    s.send.mockImplementation(async(path,...rest)=>path==='/api/mobile/v1/billing/config'?{...partial,manage:'not a url',policy:{...config.policy,monthlyPrice:1200}}:base(path,...rest));
    const loaded=await s.controller.config();
    expect(loaded).toMatchObject({ready:true,login:{apple:true,google:true},terms:'https://www.anzen-ai-portal.jp/terms',manage:'https://apps.apple.com/account/subscriptions'});
    await s.controller.purchase(loaded);
    expect(s.sdk.purchasePackage).toHaveBeenCalledTimes(1);
  });
  it('商品が0件なら止まらずにエラーを返し、次の操作で商品を取り直して買える',async()=>{
    const s=setup({atomic:true});
    s.sdk.getOfferings.mockResolvedValueOnce({all:{},current:null} as never).mockResolvedValueOnce({all:{},current:null} as never);
    await expect(s.controller.purchase(config)).rejects.toThrow('NO_PACKAGES');
    expect(s.sdk.purchasePackage).not.toHaveBeenCalled();
    await s.controller.purchase(config);
    expect(s.sdk.purchasePackage).toHaveBeenCalledTimes(1);
  });
  it('購入準備の通信が切れても止まらずにエラーを返し、次の操作で買える',async()=>{
    const s=setup({atomic:true});
    const base=s.send.getMockImplementation()!;let failed=false;
    s.send.mockImplementation(async(path,...rest)=>{if(path==='/api/billing/purchase-intents'&&!failed){failed=true;throw new Error('offline');}return base(path,...rest);});
    await expect(s.controller.purchase(config)).rejects.toThrow('STORE_NOT_OPENED');
    expect(s.sdk.purchasePackage).not.toHaveBeenCalled();
    await vi.waitFor(async()=>{await s.controller.purchase(config);});
    expect(s.sdk.purchasePackage).toHaveBeenCalledTimes(1);
  });
});
