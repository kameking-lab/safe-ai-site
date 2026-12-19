// @vitest-environment node
import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import { afterEach, expect, it, vi } from 'vitest';
import { effectiveLimits } from '@/lib/mobile/product-policy';
const limits=effectiveLimits('free');
const appLimits=effectiveLimits('free','app');
const calls=vi.hoisted(()=>({rights:vi.fn(),quota:vi.fn()}));
vi.mock('@/lib/mobile/billing-service',()=>({getEntitlement:calls.rights}));
vi.mock('@/lib/mobile/usage',()=>({memberQuotas:calls.quota,anonymousQuota:async(request:Request,feature:'law_chat'|'chemical_ra'|'ky_photo'|'voice_fix')=>{const l=request.headers.has('x-anzen-native')?appLimits:limits;return {limit:l[feature],used:1,reserved:0,remaining:l[feature]-1,resetAt:new Date().toISOString()};},upgradeAvailable:async(request:Request)=>!PUBLIC_COMMERCE_PAUSED || request.headers.has('x-anzen-native')}));
vi.mock('@/lib/mobile/http',async importOriginal=>({...await importOriginal<typeof import('@/lib/mobile/http')>(),member:async()=> 'fixture-member',json:(v:unknown)=>Response.json(v),failure:()=>Response.json({error:'failed'},{status:503})}));
import { GET } from './route';
afterEach(()=>{vi.unstubAllEnvs();vi.clearAllMocks();});
it('uses one entitlement read for both quotas and permits only the ordinary free quota during pending paid verification',async()=>{
 vi.stubEnv('AUTH_SECRET','synthetic-test-only');
 const rights={plan:'free',syncState:'pending'};calls.rights.mockResolvedValue(rights);
 calls.quota.mockResolvedValue({ky_photo:{limit:limits.ky_photo,remaining:limits.ky_photo},voice_fix:{limit:limits.voice_fix,remaining:limits.voice_fix},law_chat:{limit:limits.law_chat,used:0,reserved:0,remaining:limits.law_chat,resetAt:new Date().toISOString()},chemical_ra:{limit:limits.chemical_ra,used:0,reserved:0,remaining:limits.chemical_ra,resetAt:new Date().toISOString()}});
 const response=await GET(new Request('https://example.test/api/mobile/v1/capabilities'));
 expect(response.status).toBe(200);expect(await response.json()).toMatchObject({plan:'free',features:{ky_photo:{available:true,quota:{limit:limits.ky_photo}},voice_fix:{available:PUBLIC_COMMERCE_PAUSED,quota:{limit:limits.voice_fix}}}});expect(calls.rights).toHaveBeenCalledTimes(1);
 expect(calls.quota).toHaveBeenCalledTimes(1);
 expect(calls.quota).toHaveBeenCalledWith('fixture-member',rights);
 calls.rights.mockResolvedValue({plan:'pro',syncState:'pending'});
 expect((await GET(new Request('https://example.test/api/mobile/v1/capabilities'))).status).toBe(503);
});

it('shows a native guest the server allowance without resolving member entitlements',async()=>{
 vi.stubEnv('MOBILE_LEDGER_ENABLED','true');
 const response=await GET(new Request('https://example.test/api/mobile/v1/capabilities',{headers:{'X-Anzen-Native':'1'}}));
 // ウェブの販売停止はアプリに効かない: 無料枠（1日3回）、Pro の案内、写真KY・音声補正は会員のみ。
 expect(response.status).toBe(200);expect(await response.json()).toMatchObject({session:'anonymous',plan:'free',upgrade:true,features:{law_chat:{quota:{limit:3,remaining:2}},ky_photo:{available:false,quota:{limit:0}},voice_fix:{available:false,quota:{limit:0}}}});
 expect(calls.rights).not.toHaveBeenCalled();expect(calls.quota).not.toHaveBeenCalled();
 vi.stubEnv('MOBILE_LEDGER_ENABLED','false');expect((await GET(new Request('https://example.test/api/mobile/v1/capabilities',{headers:{'X-Anzen-Native':'1'}}))).status).toBe(503);
});

it('selects the app projection only for an authenticated Bearer client',async()=>{
 vi.stubEnv('AUTH_SECRET','synthetic-test-only');
 calls.rights.mockImplementation(async (_userId,options)=>options.surface==='app'
  ?{plan:'pro',syncState:'verified',sandbox:true}:{plan:'free',syncState:'verified'});
 calls.quota.mockResolvedValue({law_chat:{remaining:3},chemical_ra:{remaining:1}});
 const url='https://example.test/api/mobile/v1/capabilities';
 const browser=await GET(new Request(url));
 const app=await GET(new Request(url,{headers:{Authorization:'Bearer fixture'}}));
 expect(await browser.json()).toMatchObject({plan:'free',session:'member',features:{voice_fix:{available:PUBLIC_COMMERCE_PAUSED}}});
 expect(await app.json()).toMatchObject({plan:'pro',session:'member',features:{voice_fix:{available:true}}});
 expect(calls.rights).toHaveBeenNthCalledWith(1,'fixture-member',{surface:'web',snapshot:true});
 expect(calls.rights).toHaveBeenNthCalledWith(2,'fixture-member',{surface:'app',snapshot:true});
});

it('gates voice correction by plan for an app member even while web commerce is paused',async()=>{
 vi.stubEnv('AUTH_SECRET','synthetic-test-only');
 calls.rights.mockResolvedValue({plan:'free',syncState:'verified'});
 calls.quota.mockResolvedValue({law_chat:{limit:appLimits.law_chat},chemical_ra:{},ky_photo:{limit:appLimits.ky_photo},voice_fix:{limit:appLimits.voice_fix}});
 const app=await GET(new Request('https://example.test/api/mobile/v1/capabilities',{headers:{Authorization:'Bearer fixture'}}));
 expect(await app.json()).toMatchObject({plan:'free',features:{ky_photo:{available:true,quota:{limit:1}},voice_fix:{available:false,quota:{limit:0}}}});
});
