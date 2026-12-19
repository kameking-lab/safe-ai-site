#!/usr/bin/env node
// 公開中の iOS アプリが本番 API に求める約束を、本番に対して確かめる。
// アプリは配布済みのコードで動くため、サイト側の設定変更（販売の一時停止など）で
// この約束が崩れると、アプリ内の購入がその場で壊れる。公開のたびと毎日1回動かす。
// 新しい匿名ゲストを1つ作り、購入の準備をして「キャンセル」として報告する（課金は起きない）。
// 公開リポジトリのため、ログには合否と状態の名前だけを出し、トークンや ID は出さない。

const SITE = process.env.ANZEN_SITE_URL ?? "https://www.anzen-ai-portal.jp";
// 配布済みアプリに入っている商品方針の写し。アプリを更新したらここも合わせる。
const APP_POLICY = {
  productId: "jp.anzenaiportal.pro.monthly",
  entitlement: "anzen_pro",
  currency: "JPY",
  monthlyPrice: 980,
  period: "P1M",
  limits: {
    free: { law_chat: 3, chemical_ra: 1, weatherLocations: 1, notifications: false },
    pro: { law_chat: 50, chemical_ra: 10, weatherLocations: 10, notifications: true },
  },
};
const APP_LIMIT_KEYS = ["law_chat", "chemical_ra", "weatherLocations", "notifications"];

const failures = [];
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? ` (${detail})` : ""}`);
  if (!ok) failures.push(name);
  return ok;
}

async function call(path, { method = "GET", body, token, native = false } = {}) {
  const headers = { Accept: "application/json", "Content-Type": "application/json", Origin: SITE };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (native) headers["X-Anzen-Native"] = "1";
  const response = await fetch(SITE + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: "manual",
    signal: AbortSignal.timeout(25_000),
  });
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  return { status: response.status, data };
}

function appLimits(limits) {
  if (!limits || typeof limits !== "object") return null;
  return Object.fromEntries(APP_LIMIT_KEYS.map((key) => [key, limits[key]]));
}

async function main() {
  const config = await call("/api/mobile/v1/billing/config");
  check("billing config 200", config.status === 200, `status ${config.status}`);
  const c = config.data ?? {};
  check("billing config ready", c.ready === true);
  check("billing config not paused for the app", !c.salesPaused);
  check("billing config product", c.productId === APP_POLICY.productId);
  check("billing config Apple public key", typeof c.publicKey === "string" && c.publicKey.startsWith("appl_"));
  check(
    "billing config policy matches the app",
    c.policy?.monthlyPrice === APP_POLICY.monthlyPrice &&
      c.policy?.currency === APP_POLICY.currency &&
      c.policy?.period === APP_POLICY.period &&
      c.policy?.entitlement === APP_POLICY.entitlement,
  );

  const capabilities = await call("/api/mobile/v1/capabilities", { native: true });
  check("signed-out app capabilities 200", capabilities.status === 200, `status ${capabilities.status}`);
  check("signed-out app is offered Pro", capabilities.data?.upgrade === true);

  const guest = await call("/api/mobile/v1/auth/guest", { method: "POST", body: { anonymousStoreIdentity: true } });
  const token = guest.data?.token;
  if (!check("guest session", guest.status === 200 && typeof token === "string" && guest.data?.guest === true, `status ${guest.status}`)) {
    return;
  }

  const entitlement = await call("/api/me/entitlements", { token });
  const e = entitlement.data ?? {};
  check("entitlement 200", entitlement.status === 200, `status ${entitlement.status}`);
  check("new guest is free and verified", e.plan === "free" && e.syncState === "verified", `${e.plan}/${e.syncState}`);
  check(
    "entitlement limits match the app policy for the plan",
    JSON.stringify(appLimits(e.limits)) === JSON.stringify(APP_POLICY.limits[e.plan] ?? null),
  );
  check("entitlement has a store identity", typeof e.appUserId === "string" && e.appUserId.length >= 16);
  check("entitlement not pending", e.purchasePending === false);

  const attemptId = crypto.randomUUID();
  const intent = await call("/api/billing/purchase-intents", {
    method: "POST",
    token,
    body: { appUserId: e.appUserId, attemptId },
  });
  check(
    "purchase preparation (before the App Store sheet)",
    intent.status === 200 && typeof intent.data?.id === "string" && intent.data?.attemptId === attemptId,
    `status ${intent.status}${intent.data?.error?.code ? ` ${intent.data.error.code}` : ""}`,
  );
  if (typeof intent.data?.id !== "string") return;

  const outcome = await call("/api/billing/store-outcome", {
    method: "POST",
    token,
    body: { id: intent.data.id, attemptId, outcome: "cancelled" },
  });
  const o = outcome.data ?? {};
  check("cancel report 200", outcome.status === 200, `status ${outcome.status}`);
  check("after cancel still free and retryable", o.plan === "free" && o.purchaseStage === "store_cancelled_reported", `${o.plan}/${o.purchaseStage}`);
  check(
    "after cancel limits match the app policy",
    JSON.stringify(appLimits(o.limits)) === JSON.stringify(APP_POLICY.limits.free),
  );
}

try {
  await main();
} catch (error) {
  check("smoke run", false, error instanceof Error ? error.name : "error");
}
if (failures.length) {
  console.log(`\n${failures.length} check(s) failed: ${failures.join(", ")}`);
  process.exit(1);
}
console.log("\nAll app API checks passed.");
