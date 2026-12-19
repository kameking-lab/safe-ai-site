import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import { effectiveLimits,commercePausedOn } from './product-policy';
import { AsyncLocalStorage } from 'node:async_hooks';
import { createHash,randomUUID } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { billingDb,getEntitlement,lockMember,entitlementInTransaction } from './billing-service';
import { product,canUseMemberQuota,type Plan,type EntitlementSurface } from './entitlement';
import { member,json,isNativeRequest,isNativeGuestRequest,webMemberId,entitlementSurface,commerceSurface,commercePausedFor } from './http';
import { isGuestUser } from './session';
import { inspectAiOutbound } from '../ai-outbound-safety';
import { validateChatbotRequestBoundary } from '../server/chatbot-request-boundary';
import { consumeSharedRateLimit,getRateLimitSubject,peekSharedRateLimit } from '../security/shared-state';
import { webProSalesReady,appStoreSalesReady } from '../pro-sales';
import { pauseProSales,proSalesStatus } from './pro-sales-gate';
import { processPausedStripeCheckouts } from './pro-sales-checkouts';
const context=new AsyncLocalStorage<{plan:Plan;operationId?:string;sandbox?:true;surface?:EntitlementSurface}>();
/** Store tests can exercise app Pro without access to the production AI account. */
export function productionAiAllowed(){return !context.getStore()?.sandbox;}
/** The free daily limit carries the member's plan so the client can offer Pro (never to a Pro member). */
class DailyLimitError extends Error{constructor(readonly plan:Plan){super('DAILY_LIMIT_REACHED');}}
const burstMessage='短時間の利用が集中しています。60秒後に再度お試しください。';
function dailyMessage(request:Request,feature:AiFeature,plan:Plan|null){
  if(!commercePausedFor(request) && plan==='free'){
    return `今日の無料${product.limits.free[feature]}回はここまでです。日本時間の0時にまた使えます。`;
  }
  return '本日の上限に達しました。日本時間の次の0時に回復します。';
}
/** Pro can be bought from where the request came from: App Store in the app, Stripe on the web. */
export async function upgradeAvailable(request:Request,plan:Plan|null){return !commercePausedFor(request) && plan!=='pro' && (isNativeRequest(request)?appStoreSalesReady():webProSalesReady()) && !(await proSalesStatus().catch(()=>({paused:true}))).paused;}
/**
 * Anonymous web and app visitors share a daily allowance while commerce is paused or web Pro is on sale,
 * counted per visitor (IP-derived, HMAC'd) for the JST day.
 * 送信前は上限の確認だけ（増やさない）。数えるのは回答（生成または根拠なしの助言）が返った時だけ
 * ＝入力不備・同意なし・文字コード違反などで断った送信は数えない（recordAnonymousAnswer）。
 */
// 停止中はアプリの匿名利用も数える（ウェブの販売準備に関係なく、アプリの無料枠を守る）。
function trackVisitors(){return PUBLIC_COMMERCE_PAUSED || webProSalesReady();}
function visitorDailyPolicy(request:Request,feature:AiFeature){const {day}=jstKeys();return {routeKey:`free-${feature}-${day}`,limit:effectiveLimits('free',commerceSurface(request))[feature],windowMs:86400000};}
/** Display only: execution rechecks this same server-side counter in withUsage. */
export async function anonymousQuota(request:Request,feature:AiFeature){
  const policy=visitorDailyPolicy(request,feature);const {resetAt}=jstKeys();
  const remaining=trackVisitors()?(await peekSharedRateLimit({policy,rawSubject:getRateLimitSubject(request)})).remaining:policy.limit;
  return {limit:policy.limit,used:policy.limit-remaining,reserved:0,remaining,resetAt};
}
export async function anonymousFreeAllowance(request:Request,feature:AiFeature){
  if(!trackVisitors())return null;
  const {resetAt}=jstKeys();const policy=visitorDailyPolicy(request,feature);
  const result=await peekSharedRateLimit({policy,rawSubject:getRateLimitSubject(request)});
  if(result.allowed){
    if(commercePausedFor(request)){
      const burst=await consumeSharedRateLimit({
        policy:{routeKey:`visitor-burst-${feature}`,limit:product.proBurstPerMinute,windowMs:60000},
        rawSubject:getRateLimitSubject(request),
      });
      if(!burst.allowed){
        const response=json({error:{code:'BURST_LIMITED',message:burstMessage}},429);
        response.headers.set('Retry-After','60');
        return response;
      }
    }
    return null;
  }
  return json({error:{code:'DAILY_LIMIT_REACHED',message:dailyMessage(request,feature,'free'),resetAt,plan:'free',upgrade:await upgradeAvailable(request,'free')}},429);
}
async function recordAnonymousAnswer(request:Request,feature:AiFeature){
  if(!trackVisitors())return;
  await consumeSharedRateLimit({policy:visitorDailyPolicy(request,feature),rawSubject:getRateLimitSubject(request)});
}
/** 回答が返った応答だけ onAnswered を待ってから返す（SSE は最後の meta を見て判定）。 */
async function afterAnswer(response:Response,feature:AiFeature,onAnswered:()=>Promise<void>):Promise<Response>{
  const record=async(value:unknown)=>{if(value&&chargeable(value,feature)){try{await onAnswered();}catch{/* counting failure never drops a delivered answer */}}};
  if(response.headers.get('content-type')?.includes('text/event-stream') && response.body){
    const reader=response.body.getReader();let collected='';const decoder=new TextDecoder();
    const stream=new ReadableStream({async start(controller){try{
      while(true){const item=await reader.read();if(item.done)break;collected+=decoder.decode(item.value,{stream:true});controller.enqueue(item.value);}collected+=decoder.decode();
      const meta=[...collected.matchAll(/event: meta\r?\ndata: ([^\n]+)/g)].at(-1)?.[1];
      await record(meta?JSON.parse(meta):null);controller.close();
    }catch(e){controller.error(e);}},async cancel(){await reader.cancel();}});
    return new Response(stream,{status:response.status,headers:response.headers});
  }
  if(response.ok)await record(await response.clone().json().catch(()=>null));
  return response;
}
export type AiFeature='law_chat'|'chemical_ra'|'ky_photo'|'voice_fix';
export function jstKeys(now=new Date()){
  const jst=new Date(now.getTime()+9*3600000).toISOString();const day=jst.slice(0,10);
  return {day,month:day.slice(0,7),resetAt:new Date(Date.parse(day+'T00:00:00+09:00')+86400000).toISOString()};
}
export function checkBudget(committed:number,reserved:number,next:number,plan:Plan,surface:EntitlementSurface='web'){
  if(![committed,reserved,next].every(n=>Number.isSafeInteger(n)&&n>=0) || next<=0 || committed+reserved+next>product.monthlyBudgetYen)throw new Error('AI_BUDGET_STOPPED');
  if(!commercePausedOn(surface) && plan==='free' && committed+reserved+next>=45000)throw new Error('AI_BUDGET_FREE_PAUSED');
}
/** Every paid provider call, including web KY and internal retries, shares this ledger. */
export type ProviderBound={model:string;inputBytes:number;imageTokens?:1100;maxOutputTokens:number};
export const PROVIDER_MAX_OUTPUT_TOKENS=2048;
export type ProviderUsage={promptTokenCount?:number;candidatesTokenCount?:number;thoughtsTokenCount?:number;totalTokenCount?:number};
type ProviderPricing={model?:string;inputJpyPerMillion:number;outputJpyPerMillion:number;margin:number};
/** Gemini usageMetadata。思考トークンも出力費用に含め、欠損・不整合時は上限額へ戻す。 */
export function measuredProviderCost(usage:ProviderUsage|undefined,pricing:ProviderPricing,reservedYen:number){
  const input=usage?.promptTokenCount;const candidates=usage?.candidatesTokenCount;
  const valid=(n:unknown):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0;
  if(!valid(input)||!valid(candidates))return null;
  const total=usage?.totalTokenCount;const thoughts=usage?.thoughtsTokenCount;
  if(total!==undefined&&(!valid(total)||total<input+candidates))return null;
  if(thoughts!==undefined&&!valid(thoughts))return null;
  if(total===undefined&&thoughts===undefined)return null;
  const output=Math.max(candidates+(thoughts??0),total===undefined?0:total-input);
  const amountYen=Math.max(1,Math.ceil((input*pricing.inputJpyPerMillion+output*pricing.outputJpyPerMillion)/1000000*pricing.margin));
  if(!Number.isSafeInteger(amountYen)||amountYen>reservedYen)return null;
  return {amountYen,promptTokens:input,outputTokens:output};
}
export function maximumProviderCost(bound:ProviderBound,pricing:{model?:string;inputJpyPerMillion:number;outputJpyPerMillion:number;margin:number}){
  if((bound.imageTokens!==undefined && bound.imageTokens!==1100) || pricing.model!==bound.model || !Number.isSafeInteger(bound.inputBytes) || bound.inputBytes<0 || bound.inputBytes>100000 || !Number.isSafeInteger(bound.maxOutputTokens) || bound.maxOutputTokens<1 || bound.maxOutputTokens>PROVIDER_MAX_OUTPUT_TOKENS || ![pricing.inputJpyPerMillion,pricing.outputJpyPerMillion,pricing.margin].every(n=>Number.isFinite(n)&&n>0) || pricing.margin<1.25)throw new Error('AI_BUDGET_STOPPED');
  // UTF-8 byte count is a conservative input-token bound; add protocol overhead.
  return Math.max(1,Math.ceil(((bound.inputBytes+(bound.imageTokens??0)+4096)*pricing.inputJpyPerMillion+bound.maxOutputTokens*pricing.outputJpyPerMillion)/1000000*pricing.margin));
}
export async function withProviderBudget<T>(run:()=>Promise<T>,bound:ProviderBound,readUsage?:()=>ProviderUsage|undefined,{required=false}={}):Promise<T>{
  if(!productionAiAllowed())throw new Error('AI_BUDGET_STOPPED');
  if(!required && process.env.MOBILE_LEDGER_ENABLED!=='true')return run();
  const db=billingDb();const pricing={model:process.env.MOBILE_AI_PRICED_MODEL,inputJpyPerMillion:Number(process.env.MOBILE_AI_INPUT_JPY_PER_MILLION),outputJpyPerMillion:Number(process.env.MOBILE_AI_OUTPUT_JPY_PER_MILLION),margin:Number(process.env.MOBILE_AI_COST_MARGIN)};const amount=maximumProviderCost(bound,pricing);const {month}=jstKeys();
  const plan=context.getStore()?.plan??'free';const surface=context.getStore()?.surface??'web';
  const operationId=context.getStore()?.operationId;
  if(operationId){const marked=await db.mobileUsageOperation.updateMany({where:{id:operationId,status:'reserved',expiresAt:{gt:new Date()}},data:{providerStartedAt:new Date()}});if(marked.count!==1)throw new Error('OPERATION_RELEASED');}
  let salesPaused=false;
  const reservation=await db.$transaction(async tx=>{
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`anzen-budget:${month}`},0))`;
    const budget=await tx.mobileBudgetMonth.upsert({where:{month},create:{month},update:{}});
    // Commit the sales stop before throwing; throwing here would roll it back.
    if(budget.committedYen+budget.reservedYen+amount>product.monthlyBudgetYen){
      await pauseProSales(tx,month);salesPaused=true;return null;
    }
    checkBudget(budget.committedYen,budget.reservedYen,amount,plan,surface);
    await tx.mobileBudgetMonth.update({where:{month},data:{reservedYen:{increment:amount}}});
    if(budget.committedYen+budget.reservedYen+amount>=product.monthlyBudgetYen){await pauseProSales(tx,month);salesPaused=true;}
    return tx.mobileProviderReservation.create({data:{month,amountYen:amount}});
  });
  // Expire only after committing/releasing the budget lock. Maintenance retries interruptions.
  if(salesPaused)await processPausedStripeCheckouts().catch(()=>{});
  if(!reservation)throw new Error('AI_BUDGET_STOPPED');
  let completed=false;
  try{const result=await run();completed=true;return result;}finally{
    let measured:ReturnType<typeof measuredProviderCost>=null;
    if(completed&&readUsage){try{measured=measuredProviderCost(readUsage(),pricing,amount);}catch{/* unknown usage keeps the maximum */}}
    const committedYen=measured?.amountYen??amount;
    // Unknown/failed provider usage is conservatively charged at the reserved maximum.
    // If settlement storage fails, the reservation remains and continues blocking overspend.
    await db.$transaction(async tx=>{
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`anzen-budget:${month}`},0))`;
      const changed=await tx.mobileProviderReservation.updateMany({where:{id:reservation.id,status:'reserved'},data:{status:'committed'}});
      if(changed.count)await tx.mobileBudgetMonth.update({where:{month},data:{reservedYen:{decrement:amount},committedYen:{increment:committedYen}}});
    });
    console.info(JSON.stringify({event:'ai_provider_settlement',model:bound.model,reservedYen:amount,committedYen,usageBasis:measured?'measured':'reserved-maximum',...(measured?{promptTokens:measured.promptTokens,outputTokens:measured.outputTokens}:{})}));
  }
}
// Production keeps its existing ledger keys, including operations saved before this split.
function usageFeature(feature:AiFeature,sandbox?:true){
  return sandbox ? `sandbox:${feature}` : feature;
}
export async function quota(userId:string,feature:AiFeature,{tx,rights:verifiedRights,surface='web'}:{tx?:Prisma.TransactionClient;rights?:Awaited<ReturnType<typeof getEntitlement>>;surface?:EntitlementSurface}={}){
  const db=tx??billingDb();const rights=verifiedRights??await getEntitlement(userId,{surface});const {day,resetAt}=jstKeys();
  if(!tx)await billingDb().$transaction(async session=>{await lockMember(session,userId);await recoverUsageLeases(session,userId);});
  const rows=await db.mobileUsageOperation.groupBy({by:['status'],where:{userId,feature:usageFeature(feature,rights.sandbox),day},_count:true});
  const used=rows.find(r=>r.status==='completed')?._count??0;const reserved=(rows.find(r=>r.status==='reserved')?._count??0)+(rows.find(r=>r.status==='uncertain')?._count??0);const limit=rights.limits[feature];
  return {limit,used,reserved,remaining:Math.max(0,limit-used-reserved),resetAt};
}
/** Recover leases once for the member, then read both features under the same lock. */
export async function memberQuotas(userId:string,rights:Awaited<ReturnType<typeof getEntitlement>>){
  return billingDb().$transaction(async tx=>{
    await lockMember(tx,userId);await recoverUsageLeases(tx,userId);
    const read=(feature:AiFeature)=>quota(userId,feature,{tx,rights});
    const [law_chat,chemical_ra,ky_photo,voice_fix]=await Promise.all([read('law_chat'),read('chemical_ra'),read('ky_photo'),read('voice_fix')]);
    return {law_chat,chemical_ra,ky_photo,voice_fix};
  });
}
async function reserve(request:Request,userId:string,feature:AiFeature,surface:EntitlementSurface){
  // Project the same verified ledger as capabilities inside the transaction.
  // Provider reconciliation must not block sending a chat before reservation.
  const raw=await request.clone().text();if(raw.length>65536)throw new Error('INVALID_REQUEST');
  const requestHash=createHash('sha256').update(raw).digest('hex');
  const id=request.headers.get('x-operation-id')??randomUUID();if(!/^[0-9a-f-]{36}$/i.test(id))throw new Error('INVALID_REQUEST');
  const {day}=jstKeys();
  return billingDb().$transaction(async tx=>{
    await lockMember(tx,userId);
    await recoverUsageLeases(tx,userId);
    const rights=await entitlementInTransaction(tx,userId,surface);if(!canUseMemberQuota(rights))throw new Error('ENTITLEMENT_SYNC_PENDING');
    const storedFeature=usageFeature(feature,rights.sandbox);
    const previous=await tx.mobileUsageOperation.findUnique({where:{id}});
    if(previous){if(previous.userId!==userId || previous.feature!==storedFeature || previous.requestHash!==requestHash)throw new Error('INVALID_REQUEST');
      if(previous.status==='completed' && previous.response)return {id,plan:rights.plan,replay:previous.response};throw new Error(previous.status==='released'?'OPERATION_RELEASED':'OPERATION_PENDING');}
    const rows=await tx.mobileUsageOperation.findMany({where:{userId,feature:storedFeature,day,status:{in:['completed','reserved','uncertain']}},select:{createdAt:true,status:true}});
    if(rows.length>=rights.limits[feature]){if(rows.some(r=>r.status!=='completed'))throw new Error('OPERATION_PENDING');throw new DailyLimitError(rights.plan);}
    // 失敗（released）させて何度も呼ぶ使い方で費用だけが積もらないよう、失敗も含めた1日の試行にも上限を置く。
    const attempts=await tx.mobileUsageOperation.count({where:{userId,feature:storedFeature,day}});
    if(attempts>=rights.limits[feature]*3+2)throw new DailyLimitError(rights.plan);
    const recent=await tx.mobileUsageOperation.count({where:{userId,feature:storedFeature,createdAt:{gt:new Date(Date.now()-60000)}}});
    if(recent>=product.proBurstPerMinute)throw new Error('BURST_LIMITED');
    await tx.mobileUsageOperation.create({data:{id,userId,feature:storedFeature,day,requestHash,expiresAt:new Date(Date.now()+300000)}});
    return {id,plan:rights.plan,replay:null,sandbox:rights.sandbox};
  });
}
/**
 * 法令AIは「1回送って回答が返った」ら1回と数える（新しいチャットでも同じチャットの追加質問でも）。
 * 以前は条文の根拠付き回答だけを数えていたため、根拠なしの回答や追加質問が数えられず、
 * 無料3回が4〜5回目まで止まらなかった。サーバー側の失敗（回答なし）は数えない。
 */
export function chargeable(value:unknown,feature:AiFeature){
  if(!value || typeof value!=='object')return false;
  const r=value as {answer?:unknown;assessmentStatus?:string;hazards?:unknown;text?:unknown};
  if(feature==='ky_photo')return Array.isArray(r.hazards) && r.hazards.length>=3;
  if(feature==='voice_fix')return typeof r.text==='string' && r.text.trim().length>0;
  return feature==='law_chat' ? typeof r.answer==='string' && r.answer.trim().length>0 : r.assessmentStatus==='completed';
}
/** Reclaim only expired, never-dispatched leases. Unknown provider results keep a slot. */
export async function recoverUsageLeases(tx:Prisma.TransactionClient,userId:string){
  await tx.mobileUsageOperation.updateMany({where:{userId,status:'reserved',expiresAt:{lte:new Date()},providerStartedAt:null},data:{status:'released'}});
  await tx.mobileUsageOperation.updateMany({where:{userId,status:'reserved',expiresAt:{lte:new Date()},providerStartedAt:{not:null}},data:{status:'uncertain'}});
  // Provider cost reservations are deliberately untouched, including on process termination.
}
/**
 * Re-create the request with its already-read body from plain parts. The incoming request
 * may come from another runtime realm (Next's NextRequest on Vercel): `new Request(request, …)`
 * then stringifies it ("Failed to parse URL from [object Request]"). The abort signal is
 * forwarded through a local controller for the same reason.
 */
export function rebuildRequest(request:Request,body:string):Request{
  const controller=new AbortController();const source=request.signal;
  if(source?.aborted)controller.abort();else source?.addEventListener?.('abort',()=>controller.abort(),{once:true});
  return new Request(String(request.url),{method:request.method,headers:Array.from(request.headers.entries()).filter(([name])=>name.toLowerCase()!=='content-length'),body,signal:controller.signal});
}
export async function withUsage(request:Request,feature:AiFeature,run:(request:Request)=>Promise<Response>){
  if(process.env.MOBILE_LEDGER_ENABLED!=='true'){
    // Native clients cannot bypass the missing shared quota contract.
    if(isNativeRequest(request) || feature==='ky_photo' || feature==='voice_fix' || new URL(request.url).pathname==='/api/fatal-accidents/ai-cause')return json({error:{code:'ENTITLEMENT_SYNC_PENDING',message:'サーバーの共通利用枠を確認できません。'}},503);
    return run(request);
  }
  // Browser and native guests share visitor counts and the same monthly budget.
  let authenticatedWebMember:string|null=null;
  if(!isNativeRequest(request) || isNativeGuestRequest(request)){
    let signedIn:string|null=null;
    if(!isNativeGuestRequest(request)){try{signedIn=await webMemberId();}catch{signedIn=null;}}
    authenticatedWebMember=signedIn;
    if(!signedIn){
      if(commercePausedFor(request) && !isNativeGuestRequest(request) &&
        (feature==='ky_photo' || feature==='voice_fix' || new URL(request.url).pathname==='/api/fatal-accidents/ai-cause') &&
        request.headers.get('origin')!==new URL(request.url).origin)return json({error:{code:'FORBIDDEN'}},403);
      if(!commercePausedFor(request) && (feature==='ky_photo' || feature==='voice_fix'))return json({error:{code:'UNAUTHORIZED'}},401);
      let limited:Response|null;
      try{limited=await anonymousFreeAllowance(request,feature);}catch{return json({error:{code:'ENTITLEMENT_SYNC_PENDING',message:commercePausedFor(request)?'利用状況を確認できません。時間をおいてお試しください。':'無料枠を確認できないため、いまはAIを止めています。時間をおいてお試しください。'}},503);}
      if(limited)return limited;
      return context.run({plan:'free',surface:commerceSurface(request)},async()=>afterAnswer(await run(request),feature,()=>recordAnonymousAnswer(request,feature)));
    }
  }
  const chunks:Uint8Array[]=[];let bytes=0;const reader=request.body?.getReader();
  if(reader)while(true){const item=await reader.read();if(item.done)break;bytes+=item.value.byteLength;if(bytes>65536){await reader.cancel();return json({error:{code:'INVALID_REQUEST',message:'入力が長すぎます。'}},413);}chunks.push(item.value);}
  request=rebuildRequest(request,Buffer.concat(chunks).toString('utf8'));
  // 事故事例のAI（原因と対策3つ）は法令AIの回数に合算する。送るのは公表事例の本文だけなので、チャットの入力検査は当てない。
  const accidentAi=new URL(request.url).pathname==='/api/fatal-accidents/ai-cause';
  if(accidentAi){
    // 受け取るのは事例IDだけ。利用者の文字が混ざる形は通さない（検査の回り道にしない）。
    const body=await request.clone().json().catch(()=>null) as Record<string,unknown>|null;
    if(!body||Object.keys(body).length!==1||typeof body.id!=='string'||!/^\d{4}-D-\d{6}$/.test(body.id))return json({error:{code:'INVALID_REQUEST',message:'事例IDだけを送ってください。'}},400);
  }
  if(feature==='law_chat' && !accidentAi){
    const boundary=validateChatbotRequestBoundary(request);if(!boundary.allowed)return json({error:{code:'INVALID_REQUEST',message:boundary.message}},boundary.status);
    const body=await request.clone().json().catch(()=>null) as {message?:unknown;question?:unknown;privacyConfirmed?:unknown;history?:Array<{content?:unknown}>}|null;
    if(!body)return json({error:{code:'INVALID_REQUEST',message:'JSON形式の入力を確認してください。'}},400);
    const check=inspectAiOutbound({purpose:'shared-law-chat',texts:[body.message??body.question,...(Array.isArray(body.history)?body.history.map(h=>h?.content):[])],consent:body.privacyConfirmed===true,maxChars:12000,contextPolicy:'approved-server-corpus'});
    if(!check.allowed)return json({error:{code:check.reason==='consent_required'?'CONSENT_REQUIRED':'SAFETY_BLOCKED',reason:check.reason,message:check.message}},check.status);
  }
  let operation:{id:string;plan:Plan;replay:Prisma.JsonValue|null;sandbox?:true}|undefined;
  let freeGuest=false;
  let stage='authentication';
  try{
    if(authenticatedWebMember && !['GET','HEAD'].includes(request.method) && request.headers.get('origin')!==new URL(request.url).origin)throw new Error('FORBIDDEN');
    const userId=authenticatedWebMember??await member(request);
    if(!commercePausedFor(request) && feature==='ky_photo' && isNativeRequest(request) && await isGuestUser(userId))throw new Error('UNAUTHORIZED');
    stage='quota_reservation';operation=await reserve(request,userId,feature,entitlementSurface(request));
    // An app guest (bought or restored without registering) is anonymous: creating another
    // guest must not reset the visitor's free allowance, so a free guest also uses the shared one.
    if(!authenticatedWebMember&&operation.plan!=='pro'&&!operation.replay&&await isGuestUser(userId).catch(()=>false)){
      const limited=await anonymousFreeAllowance(request,feature);
      if(limited){await billingDb().mobileUsageOperation.updateMany({where:{id:operation.id,status:'reserved'},data:{status:'released'}});return limited;}
      freeGuest=true;
    }
    if(operation.replay){if(new URL(request.url).pathname.endsWith('/stream'))return new Response(`event: meta\ndata: ${JSON.stringify(operation.replay)}\n\n`,{headers:{'Content-Type':'text/event-stream','Cache-Control':'no-store'}});return json(operation.replay);}
    stage='answer';
    const response=await context.run({plan:operation.plan,operationId:operation.id,sandbox:operation.sandbox,surface:commerceSurface(request)},()=>run(request));
    const settle=async(value:unknown,completed:boolean)=>{await billingDb().mobileUsageOperation.updateMany({where:{id:operation!.id,status:'reserved'},data:{status:completed?'completed':'released',...(completed?{response:value as Prisma.InputJsonValue}:{})}});if(completed&&freeGuest)await recordAnonymousAnswer(request,feature).catch(()=>{});};
    if(response.headers.get('content-type')?.includes('text/event-stream') && response.body){
      const reader=response.body.getReader();let collected='';const decoder=new TextDecoder();
      const stream=new ReadableStream({async start(controller){try{
        while(true){const item=await reader.read();if(item.done)break;collected+=decoder.decode(item.value,{stream:true});controller.enqueue(item.value);}collected+=decoder.decode();
        const meta=[...collected.matchAll(/event: meta\r?\ndata: ([^\n]+)/g)].at(-1)?.[1];const value=meta?JSON.parse(meta):null;
        await settle(value,!!value&&chargeable(value,feature));controller.close();
      }catch(e){await settle(null,false);controller.error(e);}},async cancel(){await reader.cancel();await settle(null,false);}});
      return new Response(stream,{status:response.status,headers:response.headers});
    }
    const value=await response.clone().json().catch(()=>null);await settle(value,response.ok && !!value && chargeable(value,feature));return response;
  }catch(e){
    if(operation)await billingDb().mobileUsageOperation.updateMany({where:{id:operation.id,status:'reserved'},data:{status:'released'}}).catch(()=>{});
    const known=['UNAUTHORIZED','FORBIDDEN','INVALID_REQUEST','OPERATION_PENDING','OPERATION_RELEASED','DAILY_LIMIT_REACHED','BURST_LIMITED','ENTITLEMENT_SYNC_PENDING','AI_BUDGET_STOPPED','AI_BUDGET_FREE_PAUSED'];const code=e instanceof Error&&known.includes(e.message)?e.message:'ENTITLEMENT_SYNC_PENDING';
    const limitPlan=e instanceof DailyLimitError?e.plan:null;
    console.warn('[ai-request]',JSON.stringify({feature,stage,code,plan:operation?.plan??limitPlan??'unknown'}));
    const message=code==='DAILY_LIMIT_REACHED' ? dailyMessage(request,feature,limitPlan)
      : code==='UNAUTHORIZED' ? 'AIを利用するには会員ログインが必要です。'
      : code==='BURST_LIMITED' ? burstMessage
      : code==='OPERATION_PENDING' ? '同じ操作を処理中です。再送せず、処理の完了をお待ちください。'
      : commercePausedFor(request) && code==='AI_BUDGET_STOPPED' ? '現在の利用上限に達しました。'
      : 'サーバーの安全な実行条件を確認できません。権利の再確認をお試しください。';
    const result=json({error:{code,message,resetAt:jstKeys().resetAt,...(limitPlan?{plan:limitPlan,upgrade:await upgradeAvailable(request,limitPlan)}:{})}},code==='UNAUTHORIZED'?401:code==='FORBIDDEN'?403:code.includes('LIMIT')?429:503);
    if(code==='BURST_LIMITED')result.headers.set('Retry-After','60');return result;
  }
}
