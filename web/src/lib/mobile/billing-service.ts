import { Prisma } from '@prisma/client';
import { prisma } from '../prisma';
import { assertPurchasable, projectEntitlement, type EntitlementSnapshot } from './entitlement';
import { fetchSubscriber, verifiedAppleGrant,fetchAppleOwnership } from './revenuecat';
import { reconcileStripe } from './stripe-reconcile';
import { assertResume,canReleasePrepared,appleOutcomeStage,type ApplePurchaseOutcome,type PurchaseSource } from './purchase-state';
import { expireStripeIntent } from './stripe-purchase';
import { assertProSalesOpen,lockProSalesOpen } from './pro-sales-gate';
import { recordOperationsAlert,resolveOperationsAlert } from './operations-alerts';
const APPLE_NOT_OPENED_EVENT='apple_store_not_opened';
const appleOutcomeId=(appUserId:string,attemptId:string)=>`${APPLE_NOT_OPENED_EVENT}:${appUserId}:${attemptId}`;
const APPLE_START_RECOVERY_MS=5*60_000;
type ReservationWindow={deadline:number;signal?:AbortSignal};
function reservationTimeLeft(window:ReservationWindow){
  const ms=window.deadline-Date.now();
  if(ms<=0||window.signal?.aborted)throw new Error('PURCHASE_PREPARATION_EXPIRED');
  return ms;
}
function reservationTransaction(window:ReservationWindow){
  const ms=reservationTimeLeft(window);
  return {timeout:ms,maxWait:ms};
}
export function billingDb() { if(!prisma || process.env.MOBILE_LEDGER_ENABLED!=='true') throw new Error('ENTITLEMENT_SYNC_PENDING');return prisma; }
export async function lockMember(tx:Prisma.TransactionClient,userId:string) { await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`anzen:${userId}`},0))`; }
export async function lockPushDevice(tx:Prisma.TransactionClient,token:string) { await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`anzen-push:${token}`},0))`; }
/**
 * TestFlight / App Review buy in Apple's sandbox. Sandbox rights never reach ordinary production
 * members; only the App Review account and the owner-listed TestFlight testers
 * (MOBILE_SANDBOX_TESTER_EMAILS, comma separated, exact address match) are SANDBOX members.
 */
export function sandboxTesterEmails(env:NodeJS.ProcessEnv=process.env){return new Set((env.MOBILE_SANDBOX_TESTER_EMAILS??'').split(',').map(v=>v.trim().toLowerCase()).filter(v=>/^[^\s@]+@[^\s@]+$/.test(v)));}
async function identity(tx:Prisma.TransactionClient,userId:string) {
  const member=await tx.mobileIdentity.upsert({where:{userId},create:{userId},update:{}});
  const testers=sandboxTesterEmails();
  if(member.billingEnvironment==='SANDBOX'||!testers.size)return member;
  const production=await tx.mobileGrant.findMany({where:{userId,environment:'PRODUCTION',revoked:false,expiresAt:{gt:new Date()}}});
  if(production.some(g=>g.environment==='PRODUCTION'&&!g.revoked&&g.expiresAt>new Date()))return member;
  const user=await tx.user.findUnique({where:{id:userId},select:{email:true}});
  if(!user?.email||!testers.has(user.email.toLowerCase()))return member;
  return tx.mobileIdentity.update({where:{userId},data:{billingEnvironment:'SANDBOX'}});
}
export async function entitlementInTransaction(tx:Prisma.TransactionClient,userId:string):Promise<EntitlementSnapshot> {
  const member=await identity(tx,userId);
  const [legacy,grants,intent]=await Promise.all([tx.subscription.findUnique({where:{userId}}),tx.mobileGrant.findMany({where:{userId}}),tx.mobilePurchaseIntent.findUnique({where:{userId}})]);
  const rights=projectEntitlement(member.appUserId,legacy,grants,new Date(),member.billingEnvironment==='SANDBOX'?'SANDBOX':'PRODUCTION');
  if(rights.source==='stripe'&&!grants.some(g=>g.provider==='stripe'&&!g.revoked&&g.expiresAt>new Date()&&g.environment===(member.billingEnvironment==='SANDBOX'?'SANDBOX':'PRODUCTION')))rights.syncState='pending';
  const pending=intent?.status==='pending';
  return {...rights,purchasePending:pending,purchaseIntentId:pending?intent.id:null,purchaseSource:pending?intent.source:null,purchaseStage:pending?intent.stage:null};
}
/** Each invocation reads afresh: even an in-flight read may predate a completed purchase/revocation. */
export async function getEntitlement(userId:string,options:{refresh?:boolean}={}) {
  return readEntitlement(userId,!!options.refresh);
}
async function readEntitlement(userId:string,refresh:boolean) {
  const db=billingDb();const now=Date.now();
  const [member,legacy,grants,intent]=await Promise.all([db.$transaction(tx=>identity(tx,userId)),db.subscription.findUnique({where:{userId}}),db.mobileGrant.findMany({where:{userId}}),db.mobilePurchaseIntent.findUnique({where:{userId}})]);
  let refreshFailed=false;let refreshed=false;
  const environment=member.billingEnvironment==='SANDBOX'?'SANDBOX':'PRODUCTION';
  const currentGrants=grants.filter(g=>g.environment===environment);
  // Commit each provider independently: an Apple outage must not roll back a Stripe renewal.
  if(legacy?.stripeSubscriptionId && (refresh||now-legacy.updatedAt.getTime()>300000||!currentGrants.some(g=>g.provider==='stripe')||currentGrants.some(g=>g.provider==='stripe'&&now-g.checkedAt.getTime()>300000))){
    refreshed=true;
    try{await db.$transaction(async tx=>{await lockMember(tx,userId);await identity(tx,userId);await reconcileStripe(tx,userId);},{timeout:30000});}catch{refreshFailed=true;}
  }
  // Historical grants in another environment cannot make every GET refresh forever.
  // Include expired Apple grants and an interrupted first Apple purchase for renewal recovery.
  if((refresh&&!!process.env.REVENUECAT_IOS_PRODUCT_ID)||currentGrants.some(g=>g.provider==='app_store'&&now-g.checkedAt.getTime()>300000)||(intent?.status==='pending'&&intent.source==='app_store'&&!currentGrants.some(g=>g.provider==='app_store'))){
    refreshed=true;
    try{await reconcile(userId,{stripe:false});}catch{refreshFailed=true;}
  }
  // Re-read after provider mutations only. Ordinary reads project the fresh database rows above.
  const rights=refreshed?await db.$transaction(tx=>entitlementInTransaction(tx,userId)):{
    ...projectEntitlement(member.appUserId,legacy,grants,new Date(),environment),
    purchasePending:intent?.status==='pending',purchaseIntentId:intent?.status==='pending'?intent.id:null,
    purchaseSource:intent?.status==='pending'?intent.source:null,purchaseStage:intent?.status==='pending'?intent.stage:null,
  };
  if(rights.source==='stripe'&&!currentGrants.some(g=>g.provider==='stripe'&&!g.revoked&&g.expiresAt>new Date())&&!refreshed)rights.syncState='pending';
  if(refreshFailed&&rights.plan==='free')rights.syncState='pending';
  return rights;
}
export async function reconcile(userId:string,options:{stripe?:boolean;reservation?:ReservationWindow}={}) {
  return billingDb().$transaction(async tx=>{
    await lockMember(tx,userId);let member=await identity(tx,userId);
    let environment:'SANDBOX'|'PRODUCTION'=member.billingEnvironment==='SANDBOX'?'SANDBOX':'PRODUCTION';
    const productId=process.env.REVENUECAT_IOS_PRODUCT_ID;
    if(!productId) throw new Error('ENTITLEMENT_SYNC_PENDING');
    const raw=await fetchSubscriber(member.appUserId);
    // A verified production receipt takes priority, including for a former TestFlight member.
    const production=verifiedAppleGrant(raw,productId,new Date(),'PRODUCTION');
    if(production&&environment==='SANDBOX'){
      member=await tx.mobileIdentity.update({where:{userId},data:{billingEnvironment:'PRODUCTION'}});environment='PRODUCTION';
    }
    let grant=production??verifiedAppleGrant(raw,productId,new Date(),environment);
    // App Review and TestFlight testers who are not on the tester list also buy in Apple's sandbox.
    // An App Store build can never make a sandbox purchase, so a verified sandbox subscription on this
    // member's own app user ID moves a member without production rights to SANDBOX.
    if(!grant&&environment==='PRODUCTION'){
      const sandbox=verifiedAppleGrant(raw,productId,new Date(),'SANDBOX');
      if(sandbox&&(await entitlementInTransaction(tx,userId)).plan==='free'){
        member=await tx.mobileIdentity.update({where:{userId},data:{billingEnvironment:'SANDBOX'}});environment='SANDBOX';grant=sandbox;
      }
    }
    if(options.stripe!==false)await reconcileStripe(tx,userId);
    const checkedAt=new Date();
    // Fetch the latest authoritative subscriber state, rather than applying event order.
    await tx.mobileGrant.updateMany({where:{userId,provider:'app_store',environment},data:{revoked:true,checkedAt}});
    if(grant) {
      const originalTransactionId=await fetchAppleOwnership(member.appUserId,environment);
      const owner=await tx.mobileGrant.findUnique({where:{provider_originalTransactionId_environment:{provider:'app_store',originalTransactionId,environment}}});
      if(owner && owner.userId!==userId) throw new Error('PURCHASE_OWNED_BY_OTHER_ACCOUNT');
      await tx.mobileGrant.upsert({where:{provider_originalTransactionId_environment:{provider:'app_store',originalTransactionId,environment}},
        create:{...grant,originalTransactionId,userId,provider:'app_store',environment,checkedAt},update:{...grant,checkedAt,revoked:false}});
      const intent=await tx.mobilePurchaseIntent.findUnique({where:{userId}});
      if(intent?.status==='pending'&&intent.source==='stripe')await expireStripeIntent(tx,intent);
      await tx.mobilePurchaseIntent.updateMany({where:{userId,source:'app_store',status:'pending'},data:{status:'completed',stage:'completed'}});
    }else{
      const intent=await tx.mobilePurchaseIntent.findUnique({where:{userId}});
      const startedAt=intent?.updatedAt??intent?.createdAt;
      // Fresh negative Apple evidence permits retry on the same reservation only.
      // Keep Stripe blocked and leave explicit StoreKit approval pending.
      if(intent?.source==='app_store'&&intent.status==='pending'&&intent.stage==='store_started'&&
        startedAt&&Date.now()-startedAt.getTime()>=APPLE_START_RECOVERY_MS){
        await tx.mobilePurchaseIntent.updateMany({where:{userId,id:intent.id,status:'pending',stage:'store_started'},data:{stage:'store_unknown'}});
      }
    }
    return entitlementInTransaction(tx,userId);
  },options.reservation?reservationTransaction(options.reservation):{timeout:20000});
}
export async function reservePurchase(userId:string,source:PurchaseSource='app_store') {
  // Refresh Apple before reserving. Website rights are always read from the database.
  await reconcile(userId);
  await assertProSalesOpen();
  return billingDb().$transaction(async tx=>{
    await lockMember(tx,userId);const current=await entitlementInTransaction(tx,userId);assertPurchasable(current);
    return reserveInTransaction(tx,userId,source,current);
  });
}
async function reserveInTransaction(tx:Prisma.TransactionClient,userId:string,source:PurchaseSource,current:EntitlementSnapshot){
    const existing=await tx.mobilePurchaseIntent.findUnique({where:{userId}});
    if(existing?.status==='pending'){
      assertResume(existing,source);
      if(source==='app_store'&&existing.stage!=='prepared'){
        const previous=existing.providerRequest&&typeof existing.providerRequest==='object'&&!Array.isArray(existing.providerRequest)?existing.providerRequest:{};
        await tx.mobilePurchaseIntent.updateMany({where:{userId,id:existing.id,status:'pending',stage:existing.stage},
          data:{providerRequest:{...previous,source:'server_reconciliation',checkedAt:new Date().toISOString(),appUserId:current.appUserId,plan:current.plan,syncState:current.syncState}}});
      }
      return existing;
    }
    // Never unlock a potentially pending StoreKit transaction simply because time passed.
    return tx.mobilePurchaseIntent.upsert({where:{userId},create:{userId,source},update:{id:crypto.randomUUID(),source,stage:'prepared',providerSessionId:null,checkoutUrl:null,providerRequest:Prisma.DbNull,status:'pending',createdAt:new Date()}});
}
/** One authoritative refresh and one locked transaction before opening StoreKit. */
export async function prepareApplePurchase(userId:string,appUserId:string,attemptId:string,window:ReservationWindow={deadline:Date.now()+2500}){
  try{await reconcile(userId,{reservation:window});}catch(error){
    reservationTimeLeft(window);
    if(error instanceof Error&&['ENTITLEMENT_SYNC_PENDING','PURCHASE_OWNED_BY_OTHER_ACCOUNT'].includes(error.message))throw error;
    throw new Error('BILLING_RECONCILE_UNAVAILABLE');
  }
  return billingDb().$transaction(async tx=>{
    await lockProSalesOpen(tx);
    await lockMember(tx,userId);
    reservationTimeLeft(window);
    const current=await entitlementInTransaction(tx,userId);
    if(current.appUserId!==appUserId)throw new Error('ENTITLEMENT_SYNC_PENDING');
    assertPurchasable(current);
    if(await tx.mobileBillingEvent.findUnique({where:{id:appleOutcomeId(appUserId,attemptId)},select:{id:true}})){
      throw new Error('PURCHASE_PREPARATION_EXPIRED');
    }
    const intent=await reserveInTransaction(tx,userId,'app_store',current);
    const previous=intent.providerRequest&&typeof intent.providerRequest==='object'&&!Array.isArray(intent.providerRequest)?intent.providerRequest:{};
    if(previous.attemptId===attemptId)throw new Error('PURCHASE_PREPARATION_EXPIRED');
    const changed=await tx.mobilePurchaseIntent.updateMany({where:{userId,id:intent.id,source:'app_store',status:'pending',stage:intent.stage},data:{stage:'store_started',providerRequest:{...previous,attemptId}}});
    if(changed.count!==1)throw new Error('INVALID_REQUEST');
    reservationTimeLeft(window);
    return {id:intent.id,appUserId:current.appUserId,attemptId};
  },reservationTransaction(window));
}
export async function cancelPurchase(userId:string,id:string,source:PurchaseSource){
  return billingDb().$transaction(async tx=>{await lockMember(tx,userId);
    const intent=await tx.mobilePurchaseIntent.findUnique({where:{userId}});
    if(!intent||intent.id!==id||intent.source!==source)throw new Error('INVALID_REQUEST');
    if(source==='stripe')await expireStripeIntent(tx,intent);
    else if(canReleasePrepared(intent,source))await tx.mobilePurchaseIntent.updateMany({where:{userId,id,status:'pending',stage:'prepared'},data:{status:'cancelled',stage:'cancelled'}});
    else throw new Error('PURCHASE_PENDING');
    return entitlementInTransaction(tx,userId);});
}
export async function markStoreStarted(userId:string,id:string,attemptId?:string){
  await reconcile(userId);
  await assertProSalesOpen();
  return billingDb().$transaction(async tx=>{await lockProSalesOpen(tx);await lockMember(tx,userId);const rights=await entitlementInTransaction(tx,userId);assertPurchasable(rights);
    const intent=await tx.mobilePurchaseIntent.findUnique({where:{userId}});
    if(!intent||intent.id!==id)throw new Error('INVALID_REQUEST');
    if(attemptId&&await tx.mobileBillingEvent.findUnique({where:{id:appleOutcomeId(rights.appUserId,attemptId)},select:{id:true}})){
      throw new Error('PURCHASE_PREPARATION_EXPIRED');
    }
    assertResume(intent,'app_store');
    const previous=intent.providerRequest&&typeof intent.providerRequest==='object'&&!Array.isArray(intent.providerRequest)?intent.providerRequest:{};
    const changed=await tx.mobilePurchaseIntent.updateMany({where:{userId,id,source:'app_store',status:'pending',stage:intent.stage},data:{stage:'store_started',providerRequest:{...previous,attemptId:attemptId??null}}});
    if(changed.count!==1)throw new Error('INVALID_REQUEST');return {id};});
}
/** Record a pre-dispatch abort even if the matching reservation has not arrived. */
export async function reportAppleOutcome(userId:string,id:string|undefined,outcome:ApplePurchaseOutcome,attemptId?:string){
  return billingDb().$transaction(async tx=>{await lockMember(tx,userId);
    if(!id && (outcome!=='not_opened'||!attemptId))throw new Error('INVALID_REQUEST');
    const intent=await tx.mobilePurchaseIntent.findUnique({where:{userId}});
    if(outcome==='not_opened'&&attemptId){
      const {appUserId}=await identity(tx,userId);
      const eventId=appleOutcomeId(appUserId,attemptId);
      await tx.mobileBillingEvent.upsert({where:{id:eventId},update:{},
        create:{id:eventId,appUserId,type:APPLE_NOT_OPENED_EVENT,occurredAt:new Date(),status:'ignored',nextAttempt:new Date(Date.now()+86400000)}});
    }
    if(!intent || intent.source!=='app_store'){
      if(!id)return entitlementInTransaction(tx,userId);
      throw new Error('INVALID_REQUEST');
    }
    if(id && intent.id!==id)throw new Error('INVALID_REQUEST');
    const evidence=intent.providerRequest;
    const expected=evidence&&typeof evidence==='object'&&!Array.isArray(evidence)?evidence.attemptId:null;
    if(!id && expected!==attemptId)return entitlementInTransaction(tx,userId);
    // An outcome retried after a network loss must not overwrite a newer StoreKit attempt.
    if(expected&&expected!==attemptId)return entitlementInTransaction(tx,userId);
    if(intent.status==='pending'&&intent.stage!=='prepared'){
      // Deferred approval cannot be downgraded by a later cancellation/unknown claim.
      const stage=intent.stage==='store_deferred'?'store_deferred':appleOutcomeStage[outcome];
      await tx.mobilePurchaseIntent.updateMany({where:{userId,id:intent.id,status:'pending'},data:{stage}});
    }
    return entitlementInTransaction(tx,userId);
  });
}
export async function processBillingEvents(limit=20,deadline=Date.now()+45000) {
  const db=billingDb();
  await db.mobileBillingEvent.deleteMany({where:{type:APPLE_NOT_OPENED_EVENT,status:'ignored',nextAttempt:{lte:new Date()}}});
  const events=await db.mobileBillingEvent.findMany({where:{status:'pending',nextAttempt:{lte:new Date()}},take:limit,orderBy:{receivedAt:'asc'}});
  for(const event of events) {
    if(Date.now()>deadline)break;
    try {
      const ids=[...new Set([event.appUserId,...(Array.isArray(event.relatedAppUserIds)?event.relatedAppUserIds.filter((id):id is string=>typeof id==='string'):[])].filter((id):id is string=>!!id))];
      const members=await db.mobileIdentity.findMany({where:{appUserId:{in:ids}}});
      if(!members.length) {await db.mobileBillingEvent.update({where:{id:event.id},data:{status:'unassigned'}});continue;}
      // Reconcile both sides without merging accounts or silently moving purchase ownership.
      for(const member of members)await reconcile(member.userId);
      await db.mobileBillingEvent.update({where:{id:event.id},data:{status:'completed'}});
      await resolveOperationsAlert('billing_reconcile',event.id);
    }catch{
      const attempts=event.attempts+1;
      await db.mobileBillingEvent.update({where:{id:event.id},data:{attempts,status:'pending',nextAttempt:new Date(Date.now()+Math.min(3600000,2**Math.min(attempts,10)*10000))}});
      await recordOperationsAlert('billing_reconcile',event.id);
    }
  }
  return {processed:events.length};
}
