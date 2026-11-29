'use client';
import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { billing } from '../lib/billing';
import { sessionToken } from '../lib/session';

export function useStorePrice() {
  const [price, setPrice] = useState<string | null>(null);
  useEffect(() => {
    if(Capacitor.getPlatform()!=='ios')return;
    let generation = 0;
    const update = async (event?: Event) => {
      const signedOut = (event as CustomEvent<{signedIn?:boolean}> | undefined)?.detail?.signedIn === false;
      const ticket = ++generation;
      setPrice(null);
      try {
        const [config, member] = await Promise.all([
          billing.config(),
          signedOut ? null : sessionToken().then(token=>token?billing.entitlement():null).catch(error => {
            if (error instanceof Error && error.message === 'UNAUTHORIZED') return null;
            throw error;
          }),
        ]);
        if (!config.ready || (member && (member.plan !== 'free' || member.syncState !== 'verified'))) return;
        const offer = member ? await billing.offering(config, member) : await billing.anonymousOffering(config);
        if (ticket === generation) setPrice(offer.product.priceString);
      } catch { /* StoreKit can be temporarily unavailable. The purchase action retries. */ }
    };
    void update();
    window.addEventListener('anzen-session-changed', update);
    return () => { generation++; window.removeEventListener('anzen-session-changed', update); };
  }, []);
  return price;
}
