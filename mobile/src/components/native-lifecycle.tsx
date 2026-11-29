'use client';
import { useEffect,useState,type ReactNode } from 'react';
import { ProPurchasePresentationContext } from '@/components/pro-upsell-card';
import { installAppLifecycle } from '../lib/app-lifecycle';
import { isVerifiedPro } from '../lib/billing';
import { clearProPurchase,startProPurchase,useProPurchase } from '../lib/pro-purchase';
import { useStorePrice } from './use-store-price';
export function NativeLifecycle({children}:{children:ReactNode}){
  const [message,setMessage]=useState('');
  const price=useStorePrice();
  const {busy,result,retry}=useProPurchase();
  useEffect(()=>{
    const cleanup=installAppLifecycle();const error=(event:Event)=>setMessage(String((event as CustomEvent).detail));
    const changed=()=>{setMessage('');clearProPurchase();};
    const verified=(event:Event)=>{if(isVerifiedPro((event as CustomEvent).detail))clearProPurchase();};
    window.addEventListener('anzen-native-error',error);
    window.addEventListener('anzen-session-changed',changed);
    window.addEventListener('anzen-entitlement-changed',verified);
    return()=>{cleanup();window.removeEventListener('anzen-native-error',error);window.removeEventListener('anzen-session-changed',changed);window.removeEventListener('anzen-entitlement-changed',verified);};
  },[]);
  return <ProPurchasePresentationContext.Provider value={{price,busy,retry,message:result?.message,start:startProPurchase}}>
    {message?<p role="alert" className="bg-amber-50 p-3 text-amber-950">{message}</p>:null}
    {children}
  </ProPurchasePresentationContext.Provider>;
}
