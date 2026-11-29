// @vitest-environment node
import { beforeEach, expect, it, vi } from 'vitest';

const reportAppleOutcome=vi.hoisted(()=>vi.fn(async()=>({plan:'free',purchasePending:false})));
vi.mock('@/lib/mobile/billing-service',()=>({reportAppleOutcome}));
vi.mock('@/auth',()=>({auth:async()=>({user:{id:'member'}})}));
import { POST } from './route';

const attemptId='8facdab9-92c2-4a98-8558-ea517dd7bb6d';
const post=(body:string)=>new Request('http://localhost/api/billing/store-outcome',{
  method:'POST',headers:{Authorization:'Bearer fixture'},body,
});

beforeEach(()=>vi.clearAllMocks());

it('accepts a not-opened report before an intent ID exists and returns app rights',async()=>{
  const response=await POST(post(JSON.stringify({attemptId,outcome:'not_opened'})));
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({plan:'free',purchasePending:false});
  expect(reportAppleOutcome).toHaveBeenCalledExactlyOnceWith('member',undefined,'not_opened',attemptId,'app');
});

it.each(['{',JSON.stringify({attemptId,outcome:'cancelled'})])('returns the mobile invalid-request response for %s',async body=>{
  const response=await POST(post(body));
  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({error:{code:'INVALID_REQUEST'}});
  expect(reportAppleOutcome).not.toHaveBeenCalled();
});
