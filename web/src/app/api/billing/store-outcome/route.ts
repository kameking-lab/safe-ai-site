import { z } from 'zod';
import { reportAppleOutcome } from '@/lib/mobile/billing-service';
import { member,json,failure,entitlementSurface } from '@/lib/mobile/http';
const outcomeReport=z.object({
  id:z.string().uuid().optional(),outcome:z.enum(['cancelled','deferred','unknown','not_opened']),attemptId:z.string().uuid().optional(),
}).refine(report=>!!report.id||report.outcome==='not_opened'&&!!report.attemptId);

export async function POST(request:Request){try{
  const userId=await member(request);
  const report=outcomeReport.safeParse(await request.json().catch(()=>null));
  if(!report.success)throw new Error('INVALID_REQUEST');
  const {id,outcome,attemptId}=report.data;
  return json(await reportAppleOutcome(userId,id,outcome,attemptId,entitlementSurface(request)));
}catch(e){return failure(e);}}
