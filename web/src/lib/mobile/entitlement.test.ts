import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import { describe,expect,it } from 'vitest';
import { createHmac } from 'node:crypto';
import { projectEntitlement,assertPurchasable } from './entitlement';
import { verifyWebhook,verifiedAppleGrant } from './revenuecat';
const now=new Date('2026-11-03T01:00:00Z');const future=new Date('2026-12-03T01:00:00Z');
const apple={provider:'app_store',environment:'PRODUCTION',expiresAt:future,revoked:false};
describe('shared entitlement projection',()=>{
  it('applies feature limits independently of billing identity',()=>{
    const rights=projectEntitlement('member',null,[],now);
    expect(rights).toMatchObject({plan:'free',source:null,expiresAt:null});
    expect(rights.limits).toEqual(PUBLIC_COMMERCE_PAUSED
      ? {law_chat:50,chemical_ra:10,ky_photo:10,voice_fix:300,weatherLocations:10,notifications:true}
      : {law_chat:3,chemical_ra:1,ky_photo:1,voice_fix:0,weatherLocations:1,notifications:false});
    expect(()=>assertPurchasable(rights)).not.toThrow();
  });
  it('keeps free and Pro limits apart for the app even while web commerce is paused',()=>{
    const free=projectEntitlement('member',null,[],now,'PRODUCTION','app');
    expect(free.plan).toBe('free');
    expect(free.limits).toEqual({law_chat:3,chemical_ra:1,ky_photo:1,voice_fix:0,weatherLocations:1,notifications:false});
    const pro=projectEntitlement('member',null,[apple],now,'PRODUCTION','app');
    expect(pro.plan).toBe('pro');
    expect(pro.limits).toEqual({law_chat:50,chemical_ra:10,ky_photo:10,voice_fix:300,weatherLocations:10,notifications:true});
    // ウェブの会員は従来どおり（停止中は全員 Pro 相当）。
    expect(projectEntitlement('member',null,[],now,'PRODUCTION','web').limits.law_chat).toBe(PUBLIC_COMMERCE_PAUSED?50:3);
  });
  it('prioritizes a paid legacy Stripe member and keeps one shared allowance',()=>{const s=projectEntitlement('member',{planName:'standard',status:'active',stripeSubscriptionId:'mock_subscription',currentPeriodEnd:future},[apple],now);expect(s.plan).toBe('pro');expect(s.source).toBe('stripe');expect(s.limits.law_chat).toBe(50);expect(()=>assertPurchasable(s)).toThrow('ALREADY_SUBSCRIBED');});
  it('keeps another valid provider when one expires or is refunded',()=>{expect(projectEntitlement('member',null,[{...apple,revoked:true},apple],now).plan).toBe('pro');expect(projectEntitlement('member',null,[{...apple,environment:'SANDBOX'}],now).plan).toBe('free');expect(projectEntitlement('member',null,[{...apple,expiresAt:now}],now).plan).toBe('free');});
  it('stops stale rights after 24 hours and separates owner-designated sandbox accounts',()=>{const stale=projectEntitlement('member',null,[{...apple,checkedAt:new Date(now.getTime()-86400001)}],now);expect(stale.syncState).toBe('pending');expect(()=>assertPurchasable(stale)).toThrow('ENTITLEMENT_SYNC_PENDING');expect(projectEntitlement('review-member',null,[{...apple,environment:'SANDBOX'}],now,'SANDBOX').plan).toBe('pro');});
  it('preserves cancellation through the paid expiry and stops uncertain legacy repurchase',()=>{expect(projectEntitlement('member',{planName:'pro',status:'canceled',stripeSubscriptionId:'mock',currentPeriodEnd:future},[],now).plan).toBe('pro');const pending=projectEntitlement('member',{planName:'pro',status:'active',stripeSubscriptionId:'mock',currentPeriodEnd:null},[],now);expect(pending.syncState).toBe('pending');expect(()=>assertPurchasable(pending)).toThrow('ENTITLEMENT_SYNC_PENDING');});
});
describe('RevenueCat trust boundary',()=>{
  it('requires constant-time authorization and, when configured, a fresh raw-body HMAC',()=>{const raw='{"event":{"id":"mock"}}';const t=Math.floor(now.getTime()/1000);const signature=`t=${t},v1=${createHmac('sha256','mock-signing-secret').update(`${t}.${raw}`).digest('hex')}`;const config={authorization:'Bearer mock-webhook',signingSecret:'mock-signing-secret'};expect(verifyWebhook(raw,'Bearer mock-webhook',signature,config,now.getTime())).toBe(true);expect(verifyWebhook(raw+' ','Bearer mock-webhook',signature,config,now.getTime())).toBe(false);expect(verifyWebhook(raw,'Bearer wrong',signature,config,now.getTime())).toBe(false);expect(verifyWebhook(raw,'Bearer mock-webhook',signature,config,now.getTime()+301000)).toBe(false);expect(verifyWebhook(raw,null,null,{})).toBe(false);});
  it('requires the configured product, production Apple purchase and explicit valid expiry or grace',()=>{const raw={subscriber:{entitlements:{anzen_pro:{product_identifier:'mock_monthly',expires_date:future.toISOString(),purchase_date:now.toISOString()}},subscriptions:{mock_monthly:{store:'app_store',is_sandbox:false,expires_date:future.toISOString(),original_purchase_date:now.toISOString(),store_transaction_id:'mock_tx'}}}};expect(verifiedAppleGrant(raw,'mock_monthly',now)?.expiresAt).toEqual(future);expect(verifiedAppleGrant(raw,'other',now)).toBeNull();raw.subscriber.subscriptions.mock_monthly.is_sandbox=true;expect(verifiedAppleGrant(raw,'mock_monthly',now)).toBeNull();raw.subscriber.subscriptions.mock_monthly.is_sandbox=false;raw.subscriber.subscriptions.mock_monthly.expires_date=now.toISOString();expect(verifiedAppleGrant(raw,'mock_monthly',now)).toBeNull();});
});
