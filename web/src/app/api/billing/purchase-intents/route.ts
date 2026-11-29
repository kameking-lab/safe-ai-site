import { z } from 'zod';
import { APPLE_PREPARATION_TIMEOUT_MS, prepareApplePurchase, reservePurchase } from '@/lib/mobile/billing-service';
import { member,json,failure } from '@/lib/mobile/http';
const preparation=z.object({appUserId:z.string().min(16),attemptId:z.string().uuid()});
export async function POST(request:Request) {try{
  const deadline=Date.now()+APPLE_PREPARATION_TIMEOUT_MS;
  const userId=await member(request);
  const text=await request.text();
  let body:unknown;
  try{body=text.trim()?JSON.parse(text):{};}catch{throw new Error('INVALID_REQUEST');}
  if(body && typeof body==='object' && ('attemptId' in body || 'appUserId' in body)){
    const parsed=preparation.safeParse(body);if(!parsed.success)throw new Error('INVALID_REQUEST');
    const remaining=deadline-Date.now();
    if(remaining<=0||request.signal.aborted)throw new Error('PURCHASE_PREPARATION_EXPIRED');
    let timer:ReturnType<typeof setTimeout>|undefined;
    const expiration=new Promise<never>((_,reject)=>{
      timer=setTimeout(()=>reject(new Error('PURCHASE_PREPARATION_EXPIRED')),remaining);
    });
    try{
      const reservation=prepareApplePurchase(userId,parsed.data.appUserId,parsed.data.attemptId,{deadline,signal:request.signal});
      return json(await Promise.race([reservation,expiration]));
    }finally{clearTimeout(timer);}
  }
  const intent=await reservePurchase(userId);return json({id:intent.id,status:intent.status});
}catch(e){return failure(e);}}
