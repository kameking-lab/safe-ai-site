"use client";

import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import { useEffect, useState } from "react";

let pending: Promise<boolean> | null = null;

/** 機能の利用可否専用。契約状態は変更しない。 */
export function readProPlan(): Promise<boolean> {
  if (PUBLIC_COMMERCE_PAUSED) return Promise.resolve(true);
  pending ??= fetch("/api/me/entitlements", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : null))
    .then((body: { plan?: string } | null) => body?.plan === "pro")
    .catch(() => false);
  return pending;
}

export function useProPlan(): boolean {
  const [pro, setPro] = useState<boolean>(PUBLIC_COMMERCE_PAUSED);
  useEffect(() => {
    if (PUBLIC_COMMERCE_PAUSED) return;
    let alive = true;
    void readProPlan().then((value) => alive && setPro(value));
    const refresh = () => {
      pending = null;
      void readProPlan().then((value) => alive && setPro(value));
    };
    window.addEventListener("anzen-entitlement-changed", refresh);
    return () => {
      alive = false;
      window.removeEventListener("anzen-entitlement-changed", refresh);
    };
  }, []);
  return pro;
}
