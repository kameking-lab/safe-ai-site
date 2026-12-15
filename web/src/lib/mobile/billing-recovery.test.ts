// @vitest-environment node
import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
/* eslint-disable @typescript-eslint/no-explicit-any -- loose test doubles for the Prisma delegate surface */
import { beforeEach,afterEach,it,expect,vi } from 'vitest';
vi.mock('./pro-sales-gate',()=>({assertProSalesOpen:vi.fn(async()=>{}),lockProSalesOpen:vi.fn(async()=>{})}));
import { assertProSalesOpen,lockProSalesOpen } from './pro-sales-gate';
const state=vi.hoisted(()=>({intent:null as any,tail:Promise.resolve() as Promise<unknown>,events:new Map<string,any>(),created:0,grantAvailable:false,sandboxGrant:false,env:'PRODUCTION' as string,fetchFails:false,fetches:0,stripeFetches:0,stripeFails:false,legacy:null as any,grants:[] as any[],alias:null as string|null}));
vi.mock('./revenuecat',()=>{
 const grantFor=(appUserId:unknown,environment:string)=>(!state.alias||state.alias===appUserId)&&(environment==='SANDBOX'?state.sandboxGrant:state.grantAvailable)?{productId:'fixture-product',expiresAt:new Date(Date.now()+86400000)}:null;
 return {
 fetchSubscriber:async(appUserId:string)=>{state.fetches++;if(state.fetchFails)throw new Error('offline');return appUserId;},
 verifiedAppleGrant:(appUserId:unknown,_p:string,_n:Date,environment='PRODUCTION')=>grantFor(appUserId,environment),
 appleGrantForEnvironment:async(appUserId:string,_raw:unknown,_p:string,environment:string)=>{
   const grant=grantFor(appUserId,environment);return grant&&{grant,ownership:null};
 },
 fetchAppleOwnership:async(customerId:string)=>({key:'rc:subscription-fixture',storeTransactionId:'latest-transaction-fixture',originalCustomerId:customerId,customerId}),
 verifyAppleLegacyPurchase:async()=>false,
 };});
vi.mock('./stripe-reconcile',()=>({reconcileStripe:async()=>{state.stripeFetches++;if(state.stripeFails)throw new Error('stripe offline');if(state.legacy){state.legacy.currentPeriodEnd=new Date(Date.now()+86400000);state.legacy.updatedAt=new Date();state.grants.filter(g=>g.provider==='stripe').forEach(g=>{g.checkedAt=new Date();g.expiresAt=new Date(Date.now()+86400000);});}}}));
vi.mock('@/lib/prisma',()=>{
 const identity=()=>({userId:'member',appUserId:'immutable-member-id',appleGuestAppUserId:state.alias,billingEnvironment:state.env});
 const tx={$executeRaw:async()=>1,user:{findUnique:async()=>({id:'member',email:null,_count:{accounts:0}})},mobileIdentity:{upsert:async()=>identity(),update:async({data}:any)=>{state.env=data.billingEnvironment;return identity();},findUnique:async()=>identity()},subscription:{findUnique:async()=>state.legacy},mobileGrant:{
  findMany:async()=>state.grants,
  findUnique:async({where}:any)=>state.grants.find(g=>g.environment===where.provider_originalTransactionId_environment.environment)??null,
  updateMany:async({where,data}:any)=>{
   const rows=state.grants.filter(g=>g.environment===where.environment&&g.provider===where.provider&&
    (where.revoked===undefined||g.revoked===where.revoked)&&(!where.expiresAt||g.expiresAt>where.expiresAt.gt));
   rows.forEach(g=>Object.assign(g,data));return{count:rows.length};
  },
  upsert:async({create,update}:any)=>{const row=state.grants.find(g=>g.environment===create.environment&&g.originalTransactionId===create.originalTransactionId&&g.provider===create.provider);if(row)Object.assign(row,update);else state.grants.push({...create,revoked:false});return row??state.grants.at(-1);}
 },mobilePurchaseIntent:{
  findUnique:async()=>state.intent,
  upsert:async({create,update}:any)=>{state.created++;state.intent=state.intent?{...state.intent,...update,updatedAt:new Date()}:{id:crypto.randomUUID(),status:'pending',stage:'prepared',providerSessionId:null,createdAt:new Date(),updatedAt:new Date(),...create};return {...state.intent};},
  updateMany:async({where,data}:any)=>{
   if(!state.intent)return{count:0};
   for(const key of ['userId','id','status','source','stage'])if(where[key]!==undefined&&state.intent[key]!==where[key])return{count:0};
   if(where.updatedAt&&!(state.intent.updatedAt<=where.updatedAt.lte))return{count:0};
   Object.assign(state.intent,data,{updatedAt:new Date()});return{count:1};
  }
 },mobileBillingEvent:{
  findUnique:async({where}:any)=>state.events.get(where.id)??null,
  upsert:async({where,create}:any)=>{
   if(!state.events.has(where.id))state.events.set(where.id,create);
   return state.events.get(where.id);
  },
  findMany:async({where}:any)=>[...state.events.values()].filter(event=>event.status===where.status&&event.nextAttempt<=where.nextAttempt.lte),
  deleteMany:async({where}:any)=>{
   for(const [id,event] of state.events)if(event.type===where.type&&event.status===where.status&&event.nextAttempt<=where.nextAttempt.lte)state.events.delete(id);
  },
 }};
 return {prisma:{...tx,$transaction:<T>(run:(db:typeof tx)=>Promise<T>)=>{const next=state.tail.then(()=>run(tx));state.tail=next.catch(()=>{});return next;}}};
});
import { reservePurchase,prepareApplePurchase,cancelPurchase,markStoreStarted,reportAppleOutcome,reconcile,getEntitlement,processBillingEvents } from './billing-service';
import * as revenuecat from './revenuecat';
import { prisma } from '@/lib/prisma';
import { releaseReviewedApplePurchase,type AppleReview } from './apple-purchase-review';
beforeEach(()=>{state.intent=null;state.created=0;state.tail=Promise.resolve();state.events.clear();state.grantAvailable=false;state.sandboxGrant=false;state.env='PRODUCTION';state.grants=[];state.fetches=0;state.fetchFails=false;state.stripeFetches=0;state.stripeFails=false;state.legacy=null;state.alias=null;vi.stubEnv('MOBILE_LEDGER_ENABLED','true');vi.stubEnv('REVENUECAT_IOS_PRODUCT_ID','fixture-product');});afterEach(()=>{vi.restoreAllMocks();vi.unstubAllEnvs();});
it('grants Pro after a signed-out StoreKit purchase on the server-issued anonymous ID',async()=>{
 state.alias='$RCAnonymousID:'+'a'.repeat(32);
 const appUserId='immutable-member-id';
 expect(await getEntitlement('member',{snapshot:true})).toMatchObject({plan:'free',appUserId,appleGuestAppUserId:state.alias});
 await prepareApplePurchase('member',appUserId,crypto.randomUUID());
 state.grantAvailable=true;
 expect(await reconcile('member',{appUserId})).toMatchObject({plan:'pro',source:'app_store',purchasePending:false,limits:{law_chat:50}});
 expect(state.grants).toEqual([expect.objectContaining({userId:'member',originalTransactionId:'rc:subscription-fixture',revoked:false})]);
});
it('projects saved Pro immediately without RevenueCat, even when the provider is unavailable',async()=>{
 state.grants=[{userId:'member',provider:'app_store',environment:'PRODUCTION',expiresAt:new Date(Date.now()+86400000),checkedAt:new Date(Date.now()-600000),revoked:false}];state.fetchFails=true;
 const rights=await getEntitlement('member',{snapshot:true});expect(rights.plan).toBe('pro');expect(rights.limits.law_chat).toBe(50);expect(state.fetches).toBe(0);expect(state.stripeFetches).toBe(0);
});
it('reads display rights after the member lock, like chat reservation, when a revocation is committing',async()=>{
 state.grants=[{userId:'member',provider:'app_store',environment:'PRODUCTION',expiresAt:new Date(Date.now()+86400000),checkedAt:new Date(),revoked:false}];
 let release!:()=>void;state.tail=new Promise<void>(resolve=>{release=resolve;});
 const read=vi.spyOn(prisma!.mobileGrant,'findMany').mockImplementation((async()=>structuredClone(state.grants)) as any);
 const pending=getEntitlement('member',{snapshot:true});
 // A billing transaction owns the lock and commits the revocation before releasing it.
 await Promise.resolve();state.grants[0].revoked=true;release();
 try{expect((await pending).plan).toBe('free');expect(state.fetches).toBe(0);}
 finally{read.mockRestore();}
});
it.each(['revoked','expired','stale','other-environment'])('does not use %s ledger evidence as Pro in a snapshot',async condition=>{
 state.grants=[{userId:'member',provider:'app_store',environment:condition==='other-environment'?'SANDBOX':'PRODUCTION',expiresAt:new Date(Date.now()+(condition==='expired'?-1:86400000)),checkedAt:new Date(Date.now()-(condition==='stale'?86400001:0)),revoked:condition==='revoked'}];
 const rights=await getEntitlement('member',{snapshot:true});expect(rights.plan).toBe('free');expect(rights.limits.law_chat).toBe(PUBLIC_COMMERCE_PAUSED ? 50 : 3);expect(state.fetches).toBe(0);
});
it('does not sell while the first purchase awaits server verification in a snapshot',async()=>{
 state.intent={id:'fixture-intent',source:'app_store',status:'pending',stage:'store_started'};
 const rights=await getEntitlement('member',{snapshot:true});expect(rights).toMatchObject({plan:'free',syncState:'pending',purchasePending:true});expect(state.fetches).toBe(0);
});
it('resumes the identical reservation after app termination or network loss',async()=>{const first=await reservePurchase('member','app_store');const results=await Promise.all(Array.from({length:20},()=>reservePurchase('member','app_store')));expect(results.every(result=>result.id===first.id)).toBe(true);expect(state.created).toBe(1);});
it('atomically reserves and starts Apple with one provider reconciliation and rejects duplicate starts',async()=>{
 const attemptId=crypto.randomUUID();const prepared=await prepareApplePurchase('member','immutable-member-id',attemptId);
 expect(prepared).toEqual({id:state.intent.id,appUserId:'immutable-member-id',attemptId});expect(state.fetches).toBe(1);expect(state.stripeFetches).toBe(1);
 expect(state.intent.stage).toBe('store_started');expect(state.intent.providerRequest.attemptId).toBe(attemptId);
 await expect(prepareApplePurchase('member','immutable-member-id',crypto.randomUUID())).rejects.toThrow('PURCHASE_PENDING');expect(state.created).toBe(1);
});
it('blocks an atomic purchase for another account or an existing paid member',async()=>{
 await expect(prepareApplePurchase('member','another-member-id',crypto.randomUUID())).rejects.toThrow('ENTITLEMENT_SYNC_PENDING');expect(state.created).toBe(0);
 state.grantAvailable=true;await expect(prepareApplePurchase('member','immutable-member-id',crypto.randomUUID())).rejects.toThrow('ALREADY_SUBSCRIBED');expect(state.created).toBe(0);
});
it('retries a reported not-opened atomic attempt only after fresh authoritative reconciliation',async()=>{
 const first=await prepareApplePurchase('member','immutable-member-id',crypto.randomUUID());
 await reportAppleOutcome('member',first.id,'not_opened',first.attemptId);
 const retry=await prepareApplePurchase('member','immutable-member-id',crypto.randomUUID());expect(retry.id).toBe(first.id);expect(retry.attemptId).not.toBe(first.attemptId);expect(state.created).toBe(1);
});
it('recovers a lost atomic response by attempt ID and does not overwrite a newer attempt',async()=>{
 const first=await prepareApplePurchase('member','immutable-member-id',crypto.randomUUID());
 await reportAppleOutcome('member',undefined,'not_opened',first.attemptId);expect(state.intent.stage).toBe('store_not_opened_reported');
 const next=await prepareApplePurchase('member','immutable-member-id',crypto.randomUUID());
 await reportAppleOutcome('member',undefined,'not_opened',first.attemptId);expect(state.intent.stage).toBe('store_started');expect(state.intent.providerRequest.attemptId).toBe(next.attemptId);
});
it('rejects a preparation when its not-opened report queues during Apple reconciliation',async()=>{
 const attemptId=crypto.randomUUID();
 const providerStarted=Promise.withResolvers<void>();
 const providerResponse=Promise.withResolvers<string>();
 vi.spyOn(revenuecat,'fetchSubscriber').mockImplementationOnce(()=>{
  providerStarted.resolve();return providerResponse.promise;
 });
 const expired=expect(prepareApplePurchase('member','immutable-member-id',attemptId)).rejects.toThrow('PURCHASE_PREPARATION_EXPIRED');
 await providerStarted.promise;
 const report=reportAppleOutcome('member',undefined,'not_opened',attemptId,'app');
 providerResponse.resolve('immutable-member-id');
 expect(await report).toMatchObject({plan:'free',purchasePending:false});
 await expired;
 expect(state.intent).toBeNull();
 const retry=await prepareApplePurchase('member','immutable-member-id',crypto.randomUUID());
 expect(state.intent.providerRequest.attemptId).toBe(retry.attemptId);
});
it('fences an early not-opened report on the legacy store-started endpoint',async()=>{
 const intent=await reservePurchase('member');
 const attemptId=crypto.randomUUID();
 await reportAppleOutcome('member',undefined,'not_opened',attemptId);
 await expect(markStoreStarted('member',intent.id,attemptId)).rejects.toThrow('PURCHASE_PREPARATION_EXPIRED');
 expect(state.intent.stage).toBe('prepared');
});
it('expires stale not-opened markers without changing fresh markers or other events',async()=>{
 await reportAppleOutcome('member',undefined,'not_opened',crypto.randomUUID());
 const retained=[...state.events.values()][0];
 expect(retained.nextAttempt.getTime()-retained.occurredAt.getTime()).toBe(86_400_000);
 state.events.set('expired',{...retained,id:'expired',nextAttempt:new Date(0)});
 state.events.set('other',{...retained,id:'other',type:'webhook',nextAttempt:new Date(0)});
 expect(await processBillingEvents()).toEqual({processed:0});
 expect([...state.events.keys()]).toEqual([retained.id,'other']);
});
it('stops expired or aborted preparation before starting StoreKit',async()=>{
 const attemptId=crypto.randomUUID();
 await expect(prepareApplePurchase('member','immutable-member-id',attemptId,{deadline:Date.now()-1})).rejects.toThrow('PURCHASE_PREPARATION_EXPIRED');
 expect(state.fetches).toBe(0);
 const controller=new AbortController();
 vi.mocked(lockProSalesOpen).mockImplementationOnce(async()=>{controller.abort();});
 await expect(prepareApplePurchase('member','immutable-member-id',attemptId,{deadline:Date.now()+2500,signal:controller.signal})).rejects.toThrow('PURCHASE_PREPARATION_EXPIRED');
 expect(state.intent).toBeNull();
});
it('blocks new StoreKit starts if sales pause before committing the reservation',async()=>{
 vi.mocked(lockProSalesOpen).mockRejectedValueOnce(new Error('PRO_SALES_PAUSED'));
 await expect(prepareApplePurchase('member','immutable-member-id',crypto.randomUUID())).rejects.toThrow('PRO_SALES_PAUSED');
 expect(state.intent).toBeNull();
});
it('retries an aged Apple start after negative reconciliation while keeping Stripe and deferred approval blocked',async()=>{
 const first=await prepareApplePurchase('member','immutable-member-id',crypto.randomUUID());
 state.intent.updatedAt=new Date(Date.now()-4*60_000);
 await expect(prepareApplePurchase('member','immutable-member-id',crypto.randomUUID())).rejects.toThrow('PURCHASE_PENDING');
 state.intent.updatedAt=new Date(Date.now()-301_000);
 state.fetchFails=true;
 await expect(prepareApplePurchase('member','immutable-member-id',crypto.randomUUID())).rejects.toThrow('BILLING_RECONCILE_UNAVAILABLE');
 expect(state.intent.stage).toBe('store_started');
 state.fetchFails=false;
 await expect(reservePurchase('member','stripe')).rejects.toThrow('PURCHASE_PENDING');
 expect(state.intent.stage).toBe('store_unknown');
 const next=await prepareApplePurchase('member','immutable-member-id',crypto.randomUUID());
 expect(next.id).toBe(first.id);
 await reportAppleOutcome('member',next.id,'deferred',next.attemptId);
 state.intent.updatedAt=new Date(0);
 await expect(prepareApplePurchase('member','immutable-member-id',crypto.randomUUID())).rejects.toThrow('PURCHASE_PENDING');
 expect(state.intent.stage).toBe('store_deferred');
});
it('completes an aged start when a guest alias has an active Sandbox purchase',async()=>{
 state.alias='$RCAnonymousID:'+'a'.repeat(32);
 const intent=await reservePurchase('member');
 await markStoreStarted('member',intent.id);
 state.intent.updatedAt=new Date(0);
 state.sandboxGrant=true;
 await expect(prepareApplePurchase('member','immutable-member-id',crypto.randomUUID())).rejects.toThrow('ALREADY_SUBSCRIBED');
 expect(state.intent).toMatchObject({stage:'completed',status:'completed'});
 expect(await getEntitlement('member',{snapshot:true,surface:'app'})).toMatchObject({plan:'pro',sandbox:true});
});
it('serializes competing website and iOS starts without a second reservation',async()=>{const results=await Promise.allSettled([reservePurchase('member','stripe'),reservePurchase('member','app_store')]);expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1);expect(state.created).toBe(1);});
it('allows release before dispatch but rejects a foreign purchase source',async()=>{const first=await reservePurchase('member','app_store');await expect(cancelPurchase('member',first.id,'stripe')).rejects.toThrow('INVALID_REQUEST');await cancelPurchase('member',first.id,'app_store');expect(state.intent.status).toBe('cancelled');const next=await reservePurchase('member','stripe');expect(next.id).not.toBe(first.id);});
it('does not reopen a dispatched purchase before a result or switch its provider',async()=>{const first=await reservePurchase('member','app_store');await markStoreStarted('member',first.id);state.intent.createdAt=new Date(0);await expect(cancelPurchase('member',first.id,'app_store')).rejects.toThrow('PURCHASE_PENDING');expect(state.intent.status).toBe('pending');await expect(reservePurchase('member','app_store')).rejects.toThrow('PURCHASE_PENDING');await expect(reservePurchase('member','stripe')).rejects.toThrow('PURCHASE_PENDING');});
it('automatically verifies evidence and reuses a cancelled Apple purchase without an operator',async()=>{
  const first=await reservePurchase('member','app_store');await markStoreStarted('member',first.id);
  await reportAppleOutcome('member',first.id,'cancelled');
  const retry=await reservePurchase('member','app_store');expect(retry.id).toBe(first.id);expect(state.created).toBe(1);
  expect(state.intent.providerRequest).toMatchObject({source:'server_reconciliation',plan:'free',syncState:'verified'});
  await markStoreStarted('member',first.id);
  await expect(markStoreStarted('member',first.id)).rejects.toThrow('PURCHASE_PENDING');
  state.grantAvailable=true;expect((await reconcile('member')).plan).toBe('pro');
});
it('ignores delayed outcomes from an earlier StoreKit attempt on the same reservation',async()=>{
  const first=await reservePurchase('member');const oldAttempt=crypto.randomUUID(),newAttempt=crypto.randomUUID();
  await markStoreStarted('member',first.id,oldAttempt);await reportAppleOutcome('member',first.id,'cancelled',oldAttempt);
  await reservePurchase('member');await markStoreStarted('member',first.id,newAttempt);
  await reportAppleOutcome('member',first.id,'cancelled',oldAttempt);expect(state.intent.stage).toBe('store_started');
  await reportAppleOutcome('member',first.id,'cancelled');expect(state.intent.stage).toBe('store_started');
  await reportAppleOutcome('member',first.id,'cancelled',newAttempt);expect(state.intent.stage).toBe('store_cancelled_reported');
});
it('blocks cancelled-purchase retries during a provider outage or a sales pause',async()=>{
  const first=await reservePurchase('member');await markStoreStarted('member',first.id);await reportAppleOutcome('member',first.id,'cancelled');
  state.fetchFails=true;await expect(reservePurchase('member')).rejects.toThrow('offline');
  state.fetchFails=false;vi.mocked(assertProSalesOpen).mockRejectedValueOnce(new Error('PRO_SALES_PAUSED'));
  await expect(reservePurchase('member')).rejects.toThrow('PRO_SALES_PAUSED');expect(state.created).toBe(1);
});
it('distinguishes all reports but never treats a report or negative lookup as store closure',async()=>{
  const first=await reservePurchase('member','app_store');await markStoreStarted('member',first.id);
  for(const outcome of ['cancelled','unknown','not_opened','deferred'] as const){const rights=await reportAppleOutcome('member',first.id,outcome);expect(rights.purchasePending).toBe(true);await expect(cancelPurchase('member',first.id,'app_store')).rejects.toThrow('PURCHASE_PENDING');await expect(reservePurchase('member','stripe')).rejects.toThrow('PURCHASE_PENDING');}
  await reportAppleOutcome('member',first.id,'cancelled');expect(state.intent.stage).toBe('store_deferred');
});
function evidence(id:string):AppleReview{return {userId:'member',intentId:id,appUserId:'immutable-member-id',environment:'PRODUCTION',productId:'fixture-product',checkedAt:new Date().toISOString(),evidenceSource:'apple_support',evidenceReference:'support-case-fixture',evidenceSha256:'a'.repeat(64),resolution:'cancelled',originalAppleAccountConfirmed:true,pendingTransactionsClosed:true,activeSubscriptionAbsent:true};}
it('releases only after independent closure evidence and fresh server reconciliation, then permits web purchase',async()=>{
  const first=await reservePurchase('member','app_store');await markStoreStarted('member',first.id);const review=evidence(first.id);
  const rights=await releaseReviewedApplePurchase(review,'operator');expect(rights.purchasePending).toBe(false);expect(state.intent.providerRequest.reviewerId).toBe('operator');expect(state.intent.stage).toBe('store_closed_verified');expect((await reservePurchase('member','stripe')).source).toBe('stripe');
});
it('rejects stale evidence, another Apple identity/environment and sandbox evidence in production',async()=>{
  const first=await reservePurchase('member','app_store');await markStoreStarted('member',first.id);
  for(const change of [{checkedAt:new Date(0).toISOString()},{appUserId:'another-account-identity'},{environment:'SANDBOX'},{evidenceSource:'storekit_test_session'},{intentId:crypto.randomUUID()}])await expect(releaseReviewedApplePurchase({...evidence(first.id),...change} as AppleReview,'operator')).rejects.toThrow('PURCHASE_REVIEW_REQUIRED');
  expect(state.intent.status).toBe('pending');
});
it('recovers an approved deferred purchase from authoritative store rights and rejects manual release of paid rights',async()=>{
  const first=await reservePurchase('member','app_store');await markStoreStarted('member',first.id);await reportAppleOutcome('member',first.id,'deferred');state.grantAvailable=true;
  const rights=await reconcile('member');expect(rights.plan).toBe('pro');expect(rights.purchasePending).toBe(false);expect(state.intent.status).toBe('completed');
  await expect(releaseReviewedApplePurchase(evidence(first.id),'operator')).rejects.toThrow('PURCHASE_REVIEW_REQUIRED');await expect(reservePurchase('member','stripe')).rejects.toThrow('ALREADY_SUBSCRIBED');
});
it('grants an App Review / unlisted TestFlight sandbox purchase in the app only',async()=>{
  const first=await reservePurchase('member','app_store');await markStoreStarted('member',first.id);state.sandboxGrant=true;
  const rights=await reconcile('member',{surface:'app'});expect(state.env).toBe('SANDBOX');
  expect(rights).toMatchObject({plan:'pro',sandbox:true,source:'app_store'});
  expect(Date.parse(rights.expiresAt!)).toBeGreaterThan(Date.now());
  expect(state.intent.status).toBe('completed');
  expect(await getEntitlement('member',{snapshot:true})).toMatchObject({plan:'free',source:null,expiresAt:null});
  expect(await getEntitlement('member')).toMatchObject({plan:'free',source:null});
  expect(await getEntitlement('member',{snapshot:true,surface:'app'})).toMatchObject({plan:'pro',sandbox:true});
  const stripe=await reservePurchase('member','stripe');
  await reconcile('member',{surface:'app'});
  expect(state.intent).toMatchObject({id:stripe.id,source:'stripe',status:'pending'});
});
it('expires, revokes, and withholds stale sandbox rights on the app surface',async()=>{
  state.env='SANDBOX';
  const grant={userId:'member',provider:'app_store',environment:'SANDBOX',expiresAt:new Date(Date.now()+86400000),checkedAt:new Date(),revoked:false};
  for(const change of [{expiresAt:new Date(0)},{revoked:true},{checkedAt:new Date(Date.now()-86400001)}]){
    state.grants=[{...grant,...change}];
    expect(await getEntitlement('member',{snapshot:true,surface:'app'})).toMatchObject({plan:'free'});
  }
});
it('refreshes older merged sandbox grants on the app even if the identity defaults to production',async()=>{
  state.grants=[{userId:'member',provider:'app_store',environment:'SANDBOX',expiresAt:new Date(Date.now()+86400000),checkedAt:new Date(Date.now()-300001),revoked:false}];
  expect(await getEntitlement('member',{snapshot:true,surface:'app'})).toMatchObject({plan:'pro',sandbox:true});
  expect(await getEntitlement('member',{surface:'app'})).toMatchObject({plan:'free',source:null});
  expect(state.fetches).toBe(1);
  expect(state.grants[0].revoked).toBe(true);
});
it.each([true,false])('checks an expired merged guest purchase for renewal once (renewed: %s)',async renewed=>{
  state.alias='$RCAnonymousID:'+'a'.repeat(32);state.sandboxGrant=renewed;
  state.grants=[{userId:'member',provider:'app_store',environment:'SANDBOX',originalTransactionId:'rc:subscription-fixture',
    expiresAt:new Date(0),checkedAt:new Date(0),revoked:false}];
  expect(await getEntitlement('member',{surface:'app'})).toMatchObject({plan:renewed?'pro':'free'});
  expect(await getEntitlement('member',{surface:'app'})).toMatchObject({plan:renewed?'pro':'free'});
  expect(state.fetches).toBe(2); // Member and guest alias checked together on the first read.
  expect(await getEntitlement('member',{snapshot:true})).toMatchObject({plan:'free'});
});
it.each(['SANDBOX','PRODUCTION'])('restores Sandbox in one sync when an old production grant was revoked (previous environment: %s)',async previous=>{
  state.env=previous;state.sandboxGrant=true;
  state.grants=[{userId:'member',provider:'app_store',environment:'PRODUCTION',expiresAt:new Date(Date.now()+86400000),checkedAt:new Date(),revoked:false}];
  expect(await reconcile('member',{surface:'app'})).toMatchObject({plan:'pro',sandbox:true});
  expect(await getEntitlement('member',{snapshot:true})).toMatchObject({plan:'free',source:null});
  expect(state.grants[0].revoked).toBe(true);
});
it('retains both verified Apple purchases and immediately uses Sandbox only in the app after production ends',async()=>{
  state.grantAvailable=true;state.sandboxGrant=true;
  expect(await reconcile('member',{surface:'app'})).toMatchObject({plan:'pro',source:'app_store'});
  expect(state.grants.filter(g=>!g.revoked).map(g=>g.environment).sort()).toEqual(['PRODUCTION','SANDBOX']);
  state.grantAvailable=false;
  expect(await reconcile('member',{surface:'app'})).toMatchObject({plan:'pro',sandbox:true});
  expect(await getEntitlement('member',{snapshot:true})).toMatchObject({plan:'free'});
});
it('uses a verified production Apple purchase while Stripe verification is pending',async()=>{
  state.legacy={planName:'pro',status:'active',stripeSubscriptionId:'unconfirmed',currentPeriodEnd:new Date(Date.now()+86400000),updatedAt:new Date(),stripeCustomerId:'existing-customer'};
  state.grantAvailable=true;
  expect(await reconcile('member')).toMatchObject({plan:'pro',source:'app_store',syncState:'verified',canManageStripe:true});
});
it('keeps historical production Stripe records from promoting sandbox Stripe on the web',async()=>{
  state.env='SANDBOX';
  const future=new Date(Date.now()+86400000);
  state.legacy={planName:'pro',status:'active',stripeSubscriptionId:'sandbox-subscription',currentPeriodEnd:future,updatedAt:new Date()};
  state.grants=[
    {provider:'stripe',environment:'PRODUCTION',expiresAt:future,checkedAt:new Date(),revoked:true},
    {provider:'stripe',environment:'SANDBOX',expiresAt:future,checkedAt:new Date(),revoked:false},
  ];
  expect(await getEntitlement('member',{snapshot:true})).toMatchObject({plan:'free',source:null});
  expect(await getEntitlement('member',{snapshot:true,surface:'app'})).toMatchObject({plan:'pro',source:'stripe',sandbox:true});
});
it('uses the bound Stripe subscription even after the Apple environment changes',async()=>{
  const future=new Date(Date.now()+86400000);
  state.legacy={planName:'pro',status:'active',stripeSubscriptionId:'sub_test',currentPeriodEnd:future,updatedAt:new Date()};
  state.grants=['PRODUCTION','SANDBOX'].map(environment=>({provider:'stripe',environment,revoked:false,expiresAt:future,checkedAt:new Date(),
    originalTransactionId:environment==='PRODUCTION'?'sub_live':'sub_test'}));
  expect(await getEntitlement('member',{snapshot:true})).toMatchObject({plan:'free'});
  expect(await getEntitlement('member',{snapshot:true,surface:'app'})).toMatchObject({plan:'pro',sandbox:true});
  state.env='SANDBOX';state.legacy.stripeSubscriptionId='sub_live';
  expect(await getEntitlement('member',{snapshot:true})).toMatchObject({plan:'pro',source:'stripe',syncState:'verified'});
  state.grants.forEach((g,i)=>{g.originalTransactionId='si_'+i;});
  expect(await getEntitlement('member',{snapshot:true})).toMatchObject({plan:'free',syncState:'pending'});
  state.grants[1].revoked=true;
  state.grants.push({...state.grants[0],originalTransactionId:'sub_live',revoked:true});
  expect(await getEntitlement('member',{snapshot:true})).toMatchObject({plan:'pro',source:'stripe',syncState:'verified'});
});
it('keeps a member in PRODUCTION when there is no sandbox purchase either',async()=>{await reconcile('member');expect(state.env).toBe('PRODUCTION');});

it('recovers a former TestFlight member to verified production without relabeling sandbox grants',async()=>{
 state.sandboxGrant=true;await reconcile('member');expect(state.env).toBe('SANDBOX');
 state.sandboxGrant=false;state.grantAvailable=true;
 const rights=await reconcile('member');expect(state.env).toBe('PRODUCTION');expect(rights.plan).toBe('pro');
 expect(state.grants.map(g=>g.environment).sort()).toEqual(['PRODUCTION','SANDBOX']);
});
it('automatically refreshes expired grants when a renewal webhook is missing',async()=>{
 state.grants=[{userId:'member',provider:'app_store',environment:'PRODUCTION',expiresAt:new Date(0),checkedAt:new Date(0),revoked:false}];
 state.grantAvailable=true;expect((await getEntitlement('member')).plan).toBe('pro');expect(state.fetches).toBe(1);
});
it('recovers a purchase interrupted before the first grant and never confirms free on a failed refresh',async()=>{
 state.intent={id:'intent',userId:'member',source:'app_store',status:'pending',stage:'store_started'};
 state.fetchFails=true;expect((await getEntitlement('member')).syncState).toBe('pending');
 state.fetchFails=false;state.grantAvailable=true;expect((await getEntitlement('member')).plan).toBe('pro');expect(state.intent.status).toBe('completed');
});

it('recovers an expired Stripe renewal independently of an Apple outage and missing webhook',async()=>{
 state.legacy={planName:'pro',status:'active',stripeSubscriptionId:'sub_fixture',currentPeriodEnd:new Date(0),updatedAt:new Date(0)};
 state.grants=['stripe','app_store'].map(provider=>({userId:'member',provider,environment:'PRODUCTION',expiresAt:new Date(0),checkedAt:new Date(0),revoked:false}));
 state.fetchFails=true;
 const rights=await getEntitlement('member');expect(rights.plan).toBe('pro');expect(rights.syncState).toBe('verified');expect(state.stripeFetches).toBe(1);expect(state.fetches).toBe(1);
});
it('does not call Apple for a Stripe-only renewal or historical sandbox grants',async()=>{
 state.legacy={planName:'pro',status:'active',stripeSubscriptionId:'sub_fixture',currentPeriodEnd:new Date(0),updatedAt:new Date(0)};
 state.grants=[{provider:'stripe',environment:'PRODUCTION',expiresAt:new Date(0),checkedAt:new Date(0),revoked:false},{provider:'app_store',environment:'SANDBOX',expiresAt:new Date(0),checkedAt:new Date(0),revoked:false}];
 state.fetchFails=true;
 for(let i=0;i<3;i++)expect((await getEntitlement('member')).plan).toBe('pro');
 expect(state.stripeFetches).toBe(1);expect(state.fetches).toBe(0);
});
it('refreshes production Apple once while leaving historical sandbox checks untouched',async()=>{
 state.grantAvailable=true;state.grants=['SANDBOX','PRODUCTION'].map(environment=>({userId:'member',provider:'app_store',environment,expiresAt:new Date(0),checkedAt:new Date(0),revoked:false}));
 for(let i=0;i<3;i++)expect((await getEntitlement('member')).plan).toBe('pro');
 expect(state.fetches).toBe(1);expect(state.grants.find(g=>g.environment==='SANDBOX').checkedAt.getTime()).toBe(0);
});
it('retains an Apple recovery even when a separate Stripe refresh fails',async()=>{
 state.legacy={planName:'pro',status:'past_due',stripeSubscriptionId:'sub_fixture',currentPeriodEnd:new Date(0),updatedAt:new Date(0)};
 state.grants=[{userId:'member',provider:'app_store',environment:'PRODUCTION',expiresAt:new Date(0),checkedAt:new Date(0),revoked:false}];state.stripeFails=true;state.grantAvailable=true;
 expect((await getEntitlement('member')).source).toBe('app_store');expect(state.fetches).toBe(1);expect(state.stripeFetches).toBe(1);
});
it('verifies overlapping entitlement reads independently without caching completed reads',async()=>{
 state.grants=[{userId:'member',provider:'app_store',environment:'PRODUCTION',expiresAt:new Date(0),checkedAt:new Date(0),revoked:false}];state.grantAvailable=true;
 const rights=await Promise.all(Array.from({length:5},()=>getEntitlement('member')));
 expect(rights.every(r=>r.plan==='pro')).toBe(true);expect(state.fetches).toBe(5);
 state.grants=[];expect((await getEntitlement('member')).plan).toBe('free');
});
it('identifies reconciliation failure before preparing or opening a store transaction',async()=>{
 state.fetchFails=true;
 await expect(prepareApplePurchase('member','immutable-member-id',crypto.randomUUID())).rejects.toThrow('BILLING_RECONCILE_UNAVAILABLE');
 expect(state.created).toBe(0);
});
it('manual refresh verifies even a recently checked Apple grant and never reuses a completed read',async()=>{
 state.grants=[{userId:'member',provider:'app_store',environment:'PRODUCTION',expiresAt:new Date(Date.now()+86400000),checkedAt:new Date(),revoked:false}];
 expect((await getEntitlement('member')).plan).toBe('pro');expect(state.fetches).toBe(0);
 expect((await getEntitlement('member',{refresh:true})).plan).toBe('free');expect(state.fetches).toBe(1);
});
it('manual refresh also verifies recently checked Stripe rights',async()=>{
 state.legacy={planName:'pro',status:'active',stripeSubscriptionId:'sub_fixture',currentPeriodEnd:new Date(Date.now()+86400000),updatedAt:new Date()};
 state.grants=[{provider:'stripe',environment:'PRODUCTION',expiresAt:new Date(Date.now()+86400000),checkedAt:new Date(),revoked:false}];
 await getEntitlement('member');expect(state.stripeFetches).toBe(0);
 await getEntitlement('member',{refresh:true});expect(state.stripeFetches).toBe(1);
});
it('manual refresh discovers an Apple purchase even before a grant webhook has arrived',async()=>{
 state.grantAvailable=true;
 expect((await getEntitlement('member')).plan).toBe('free');expect(state.fetches).toBe(0);
 expect((await getEntitlement('member',{refresh:true})).plan).toBe('pro');expect(state.fetches).toBe(1);
});
it('rejects reconciliation for an SDK identity from a previous login before querying providers',async()=>{
 state.grantAvailable=true;
 await expect(reconcile('member',{appUserId:'previous-member-identifier'})).rejects.toThrow('UNAUTHORIZED');
 expect(state.fetches).toBe(0);expect(state.grants).toHaveLength(0);
});
it('reconciles the same returning identity and reads its completed rights without another purchase',async()=>{
 state.sandboxGrant=true;state.intent={id:crypto.randomUUID(),userId:'member',source:'app_store',status:'pending',stage:'store_started'};
 const rights=await reconcile('member',{appUserId:'immutable-member-id',surface:'app'});
 expect(rights.plan).toBe('pro');expect(rights.limits.law_chat).toBe(50);expect(rights.purchasePending).toBe(false);
 expect((await getEntitlement('member',{surface:'app'})).plan).toBe('pro');expect(state.created).toBe(0);expect(state.env).toBe('SANDBOX');
});
it.each([false,true])('does not reuse a pre-mutation in-flight read (previously paid: %s)',async(wasPaid)=>{
 const grant={userId:'member',provider:'app_store',environment:'PRODUCTION',expiresAt:new Date(Date.now()+86400000),checkedAt:new Date(),revoked:false};
 state.grants=wasPaid?[grant]:[];
 let release!:()=>void;state.tail=new Promise<void>(resolve=>{release=resolve;});
 const read=vi.spyOn(prisma!.mobileGrant,'findMany');
 // Real Prisma reads return snapshots, not mutable references to later database changes.
 read.mockResolvedValueOnce(structuredClone(state.grants));
 const beforePurchaseOrRevocation=getEntitlement('member');
 state.grants=wasPaid?[]:[grant];
 const afterPurchaseOrRevocation=getEntitlement('member');
 release();
 try {
  expect((await beforePurchaseOrRevocation).plan).toBe(wasPaid?'pro':'free');
  expect((await afterPurchaseOrRevocation).plan).toBe(wasPaid?'free':'pro');
 } finally {read.mockRestore();}
});
it('each explicit refresh performs its own provider verification even while another is pending',async()=>{
 let release!:()=>void;state.tail=new Promise<void>(resolve=>{release=resolve;});
 const first=getEntitlement('member',{refresh:true});
 const second=getEntitlement('member',{refresh:true});
 release();await Promise.all([first,second]);
 expect(state.fetches).toBe(2);
});
