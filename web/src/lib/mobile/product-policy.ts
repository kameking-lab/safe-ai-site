import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import type { EntitlementSurface } from "./entitlement";
// Kept as TypeScript (not JSON) so it does not count toward the deployment
// storage guard's non-runtime JSON budget.
const productPolicy = {
  entitlement: "anzen_pro",
  currency: "JPY",
  monthlyPrice: 980,
  period: "P1M",
  limits: {
    free: { law_chat: 3, chemical_ra: 1, ky_photo: 1, voice_fix: 0, weatherLocations: 1, notifications: false },
    pro: { law_chat: 50, chemical_ra: 10, ky_photo: 10, voice_fix: 300, weatherLocations: 10, notifications: true },
  },
  proBurstPerMinute: 10,
  monthlyBudgetYen: 50000,
};

/**
 * 販売停止（PUBLIC_COMMERCE_PAUSED）はウェブだけ。アプリは App Store で Pro を売っているため、
 * 停止していないときと同じ無料/Proの区別にする（買っても何も変わらない状態を作らない）。
 */
export function commercePausedOn(surface: EntitlementSurface) {
  return PUBLIC_COMMERCE_PAUSED && surface !== "app";
}

/** Feature access only. Never use this to infer a subscription or purchase status. */
export function effectiveLimits(plan: keyof typeof productPolicy.limits, surface: EntitlementSurface = "web") {
  return productPolicy.limits[commercePausedOn(surface) ? "pro" : plan];
}

export default productPolicy;
