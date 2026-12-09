"use client";

import { useEffect, useState } from "react";

let pending: Promise<boolean> | null = null;

/** ログイン中の人が Pro かどうか（1ページで1回だけ問い合わせる）。未ログイン・取得失敗は false。 */
export function readProPlan(): Promise<boolean> {
  pending ??= fetch("/api/me/entitlements", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : null))
    .then((body: { plan?: string } | null) => body?.plan === "pro")
    .catch(() => false);
  return pending;
}

export function useProPlan(): boolean {
  const [pro, setPro] = useState(false);
  useEffect(() => {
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
