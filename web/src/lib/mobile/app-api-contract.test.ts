// @vitest-environment node
/**
 * 配布済み iOS アプリが依存している API の約束を固定するテスト。
 *
 * アプリのコードは審査を通った版がそのまま利用者の端末で動くため、サーバー側の都合（ウェブの販売停止
 * スイッチなど）で応答の形や値が変わっても、アプリ側では直せない。ここではアプリ内に同梱されている
 * 検証スキーマと商品ポリシーの写しを使い、PUBLIC_COMMERCE_PAUSED が true / false のどちらでも
 * アプリへの応答が受け入れられることを確かめる。
 *
 * - 権利（/api/me/entitlements）: アプリは limits の4項目が同梱ポリシーの plan の値と完全一致
 *   （JSON.stringify で比較）しないと購入ボタンがエラーになる。
 * - 課金設定（/api/mobile/v1/billing/config）: 形が崩れると購入画面を開けない。
 * - 機能一覧（/api/mobile/v1/capabilities）: 無料の利用者に Pro の案内（upgrade）を出す。
 *
 * ウェブ側の挙動（停止中はウェブの全員が Pro 相当）も併せて記録し、両面を1か所で読めるようにする。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

// --- アプリに同梱されている商品ポリシーとスキーマの写し（アプリ側を変えない限り、ここも変えない） ---

/** アプリ同梱の product-policy.json（キーの順番も含めて写す）。 */
const APP_PRODUCT = {
  entitlement: 'anzen_pro',
  currency: 'JPY',
  monthlyPrice: 980,
  period: 'P1M',
  limits: {
    free: { law_chat: 3, chemical_ra: 1, weatherLocations: 1, notifications: false },
    pro: { law_chat: 50, chemical_ra: 10, weatherLocations: 10, notifications: true },
  },
  proBurstPerMinute: 10,
  monthlyBudgetYen: 50000,
} as const;
const APP_LIMIT_KEYS = ['law_chat', 'chemical_ra', 'weatherLocations', 'notifications'] as const;

const snapshotSchema = z.object({
  plan: z.enum(['free', 'pro']),
  source: z.enum(['stripe', 'app_store']).nullable(),
  syncState: z.enum(['verified', 'pending', 'unavailable']),
  expiresAt: z.string().nullable(),
  appUserId: z.string().min(16),
  appleGuestAppUserId: z.string().regex(/^\$RCAnonymousID:[a-f0-9]{32}$/).optional(),
  verifiedAt: z.string().datetime(),
  canManageStripe: z.boolean().default(false),
  purchasePending: z.boolean().default(false),
  purchaseIntentId: z.string().nullable().default(null),
  purchaseSource: z.string().nullable().default(null),
  purchaseStage: z.string().nullable().default(null),
  limits: z.object({ law_chat: z.number(), chemical_ra: z.number(), weatherLocations: z.number(), notifications: z.boolean() }),
})
  .refine(s => JSON.stringify(s.limits) === JSON.stringify(APP_PRODUCT.limits[s.plan]))
  .refine(s => s.plan !== 'pro' || (!!s.expiresAt && Number.isFinite(Date.parse(s.expiresAt))));

const billingConfigSchema = z.object({
  ready: z.boolean(),
  salesPaused: z.boolean().optional(),
  salesMessage: z.string().nullable().optional(),
  publicKey: z.string().nullable(),
  productId: z.string().nullable(),
  offeringId: z.string().nullable(),
  policy: z.object({ monthlyPrice: z.number(), currency: z.string(), period: z.string(), entitlement: z.string() }),
  login: z.object({ apple: z.boolean(), google: z.boolean() }),
  terms: z.string().url(),
  privacy: z.string().url(),
  manage: z.string().url(),
});

// --- モック（既存の mobile テストと同じく prisma・会員認証だけを差し替え、権利の計算は本物を通す） ---

type FixtureGrant = { provider: string; environment: string; revoked: boolean; expiresAt: Date; checkedAt: Date; originalTransactionId: string };
type FixtureLegacy = { planName: string; status: string; stripeSubscriptionId: string; stripeCustomerId: string; currentPeriodEnd: Date; updatedAt: Date };
const fixture = vi.hoisted(() => ({
  paused: true,
  legacy: null as FixtureLegacy | null,
  grants: [] as FixtureGrant[],
}));

// 実際の値（現在は true）に関係なく、両方の値で同じ約束が守られることを確かめる。
vi.mock('@/config/commerce-visibility', async importOriginal => {
  const actual = await importOriginal<typeof import('@/config/commerce-visibility')>();
  return { ...actual, get PUBLIC_COMMERCE_PAUSED() { return fixture.paused; } };
});
vi.mock('@/lib/prisma', () => {
  const tx = {
    $executeRaw: async () => 1,
    mobileIdentity: { upsert: async () => ({ userId: 'fixture-member', appUserId: 'fixture-app-user-0001', billingEnvironment: 'PRODUCTION', appleGuestAppUserId: null }) },
    subscription: { findUnique: async () => fixture.legacy },
    mobileGrant: { findMany: async () => fixture.grants },
    mobilePurchaseIntent: { findUnique: async () => null },
    mobileBudgetMonth: { findUnique: async () => null, updateMany: async () => ({ count: 0 }) },
    mobileUsageOperation: { updateMany: async () => ({ count: 0 }), groupBy: async () => [] },
  };
  return { prisma: { ...tx, $transaction: async <T>(run: (db: typeof tx) => Promise<T>) => run(tx) } };
});
vi.mock('@/lib/mobile/http', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/mobile/http')>(),
  member: async () => 'fixture-member',
}));

import { projectEntitlement, type Grant } from './entitlement';
import productPolicy from './product-policy';
import { upgradeAvailable } from './usage';
import { __resetDevelopmentSharedStateForTests } from '@/lib/security/shared-state';
import { GET as getEntitlementsRoute } from '@/app/api/me/entitlements/route';
import { GET as getBillingConfigRoute } from '@/app/api/mobile/v1/billing/config/route';
import { GET as getCapabilitiesRoute } from '@/app/api/mobile/v1/capabilities/route';

const now = new Date('2026-12-19T01:00:00Z');
const future = new Date('2027-01-19T01:00:00Z');
const appleGrant: Grant = { provider: 'app_store', environment: 'PRODUCTION', revoked: false, expiresAt: future, checkedAt: now };
const APP_SALES_ENV = {
  MOBILE_IAP_ENABLED: 'true',
  MOBILE_LEDGER_ENABLED: 'true',
  REVENUECAT_IOS_PUBLIC_SDK_KEY: 'appl_fixture',
  REVENUECAT_IOS_PRODUCT_ID: 'fixture_monthly',
  REVENUECAT_IOS_OFFERING_ID: 'fixture_offering',
  REVENUECAT_SECRET_API_KEY: 'fixture',
  REVENUECAT_V2_SECRET_API_KEY: 'fixture',
  REVENUECAT_PROJECT_ID: 'fixture',
  REVENUECAT_IOS_V2_PRODUCT_ID: 'fixture',
  REVENUECAT_WEBHOOK_AUTHORIZATION: 'fixture',
  AUTH_APPLE_ID: 'fixture',
  AUTH_APPLE_SECRET: 'fixture',
  AUTH_GOOGLE_ID: 'fixture',
  AUTH_SECRET: 'synthetic-test-only',
} as const;

/** アプリが受け取る権利として成立しているか（同梱スキーマと順番まで含めた比較）。 */
function expectAppAcceptsSnapshot(body: unknown, plan: 'free' | 'pro') {
  const parsed = snapshotSchema.safeParse(body);
  expect(parsed.success, JSON.stringify(parsed.error?.issues)).toBe(true);
  if (!parsed.success) return;
  expect(parsed.data.plan).toBe(plan);
  expect(parsed.data.limits).toEqual(APP_PRODUCT.limits[plan]);
  // zod の版によっては余分なキーを落とした後も入力側の順番が残るため、サーバーの順番自体も同梱ポリシーと揃える。
  const limits = (body as { limits: Record<string, unknown> }).limits;
  expect(Object.keys(limits).filter(key => (APP_LIMIT_KEYS as readonly string[]).includes(key))).toEqual(Object.keys(APP_PRODUCT.limits[plan]));
  const picked = Object.fromEntries(APP_LIMIT_KEYS.map(key => [key, limits[key]]));
  expect(JSON.stringify(picked)).toBe(JSON.stringify(APP_PRODUCT.limits[plan]));
}

beforeEach(() => {
  fixture.legacy = null;
  fixture.grants = [];
  __resetDevelopmentSharedStateForTests();
  for (const [name, value] of Object.entries(APP_SALES_ENV)) vi.stubEnv(name, value);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

it('アプリ同梱ポリシーの4項目と価格は、サーバーの商品ポリシーと一致する', () => {
  for (const plan of ['free', 'pro'] as const) {
    expect(Object.fromEntries(APP_LIMIT_KEYS.map(key => [key, productPolicy.limits[plan][key]]))).toEqual(APP_PRODUCT.limits[plan]);
  }
  expect({ entitlement: productPolicy.entitlement, currency: productPolicy.currency, monthlyPrice: productPolicy.monthlyPrice, period: productPolicy.period })
    .toEqual({ entitlement: APP_PRODUCT.entitlement, currency: APP_PRODUCT.currency, monthlyPrice: APP_PRODUCT.monthlyPrice, period: APP_PRODUCT.period });
});

describe.each([true, false])('PUBLIC_COMMERCE_PAUSED=%s', paused => {
  beforeEach(() => { fixture.paused = paused; });

  describe('権利の計算（projectEntitlement）', () => {
    it('アプリでは無料会員・Pro会員とも、同梱ポリシーどおりの limits を返す', () => {
      const free = projectEntitlement('fixture-app-user-0001', null, [], now, 'PRODUCTION', 'app');
      expect(free).toMatchObject({ plan: 'free', source: null, syncState: 'verified' });
      expectAppAcceptsSnapshot(free, 'free');

      const apple = projectEntitlement('fixture-app-user-0001', null, [appleGrant], now, 'PRODUCTION', 'app');
      expect(apple).toMatchObject({ plan: 'pro', source: 'app_store', syncState: 'verified' });
      expectAppAcceptsSnapshot(apple, 'pro');

      const stripe = projectEntitlement('fixture-app-user-0001',
        { planName: 'pro', status: 'active', stripeSubscriptionId: 'sub_fixture', stripeCustomerId: 'cus_fixture', currentPeriodEnd: future, updatedAt: now },
        [], now, 'PRODUCTION', 'app');
      expect(stripe).toMatchObject({ plan: 'pro', source: 'stripe', canManageStripe: true });
      expectAppAcceptsSnapshot(stripe, 'pro');
    });

    it('ウェブでは、停止中は無料会員にも Pro 相当の limits を出す（アプリには効かせない）', () => {
      const web = projectEntitlement('fixture-app-user-0001', null, [], now, 'PRODUCTION', 'web');
      expect(web.plan).toBe('free');
      expect(web.limits).toEqual(paused ? productPolicy.limits.pro : productPolicy.limits.free);
      // 停止中のウェブ向けの値は、アプリが受け取れば購入ボタンのエラーになる組み合わせ（plan:free と Pro の limits）。
      expect(snapshotSchema.safeParse(web).success).toBe(!paused);
    });
  });

  describe('GET /api/me/entitlements', () => {
    it('Bearer（アプリ）の無料会員には、同梱ポリシーどおりの無料の limits を返す', async () => {
      const response = await getEntitlementsRoute(new Request('https://example.test/api/me/entitlements', { headers: { authorization: 'Bearer fixture-session' } }));
      expect(response.status).toBe(200);
      expectAppAcceptsSnapshot(await response.json(), 'free');
    });

    it('Bearer（アプリ）の Pro 会員（App Store・Stripe）には、同梱ポリシーどおりの Pro の limits を返す', async () => {
      fixture.grants = [{ ...appleGrant, checkedAt: new Date(), expiresAt: new Date(Date.now() + 30 * 86400000), originalTransactionId: 'fixture-apple-tx' }];
      const apple = await getEntitlementsRoute(new Request('https://example.test/api/me/entitlements', { headers: { authorization: 'Bearer fixture-session' } }));
      expect(apple.status).toBe(200);
      const appleBody = await apple.json();
      expect(appleBody).toMatchObject({ source: 'app_store', syncState: 'verified' });
      expectAppAcceptsSnapshot(appleBody, 'pro');

      const periodEnd = new Date(Date.now() + 30 * 86400000);
      fixture.legacy = { planName: 'pro', status: 'active', stripeSubscriptionId: 'sub_fixture', stripeCustomerId: 'cus_fixture', currentPeriodEnd: periodEnd, updatedAt: new Date() };
      fixture.grants = [{ provider: 'stripe', environment: 'PRODUCTION', revoked: false, expiresAt: periodEnd, checkedAt: new Date(), originalTransactionId: 'sub_fixture' }];
      const stripe = await getEntitlementsRoute(new Request('https://example.test/api/me/entitlements', { headers: { authorization: 'Bearer fixture-session' } }));
      expect(stripe.status).toBe(200);
      const stripeBody = await stripe.json();
      expect(stripeBody).toMatchObject({ source: 'stripe', syncState: 'verified' });
      expectAppAcceptsSnapshot(stripeBody, 'pro');
    });

    it('ブラウザ（Cookie）の無料会員は、停止中のみ Pro 相当の limits になる', async () => {
      const response = await getEntitlementsRoute(new Request('https://example.test/api/me/entitlements'));
      expect(response.status).toBe(200);
      const body = await response.json();
      expect(body.plan).toBe('free');
      expect(body.limits).toEqual(paused ? productPolicy.limits.pro : productPolicy.limits.free);
    });
  });

  describe('GET /api/mobile/v1/billing/config', () => {
    it('販売準備がそろっていれば、アプリのスキーマを満たし、販売停止にはならない', async () => {
      const response = await getBillingConfigRoute();
      expect(response.status).toBe(200);
      const body: unknown = await response.json();
      const parsed = billingConfigSchema.safeParse(body);
      expect(parsed.success, JSON.stringify(parsed.error?.issues)).toBe(true);
      if (!parsed.success) return;
      // ウェブの販売停止スイッチは、App Store の販売（salesPaused）に影響させない。
      expect(parsed.data.salesPaused ?? false).toBe(false);
      expect(parsed.data).toMatchObject({ ready: true, publicKey: 'appl_fixture', productId: 'fixture_monthly', offeringId: 'fixture_offering', login: { apple: true, google: true } });
      expect(parsed.data.policy).toEqual({ monthlyPrice: APP_PRODUCT.monthlyPrice, currency: APP_PRODUCT.currency, period: APP_PRODUCT.period, entitlement: APP_PRODUCT.entitlement });
    });

    it('準備が欠けていても形は保ち、鍵は出さない', async () => {
      vi.stubEnv('REVENUECAT_IOS_PUBLIC_SDK_KEY', '');
      const response = await getBillingConfigRoute();
      const parsed = billingConfigSchema.safeParse(await response.json());
      expect(parsed.success, JSON.stringify(parsed.error?.issues)).toBe(true);
      expect(parsed.data).toMatchObject({ ready: false, publicKey: null, productId: null, offeringId: null });
    });
  });

  describe('GET /api/mobile/v1/capabilities', () => {
    const url = 'https://example.test/api/mobile/v1/capabilities';

    it('アプリの未ログイン（X-Anzen-Native）には、無料枠と Pro の案内（upgrade）を出す', async () => {
      const response = await getCapabilitiesRoute(new Request(url, { headers: { 'X-Anzen-Native': '1', 'x-forwarded-for': '198.51.100.7' } }));
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({
        plan: 'free', session: 'anonymous', upgrade: true,
        features: { law_chat: { available: true, quota: { limit: APP_PRODUCT.limits.free.law_chat } }, ky_photo: { available: false }, voice_fix: { available: false } },
      });
    });

    it('アプリの無料会員（Bearer）には無料の枠を、上限到達時には Pro の案内を出す', async () => {
      const response = await getCapabilitiesRoute(new Request(url, { headers: { authorization: 'Bearer fixture-session' } }));
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({
        plan: 'free', session: 'member',
        features: { law_chat: { quota: { limit: APP_PRODUCT.limits.free.law_chat } }, chemical_ra: { quota: { limit: APP_PRODUCT.limits.free.chemical_ra } }, voice_fix: { available: false } },
      });
      // 会員の機能一覧には upgrade がなく、上限到達（DAILY_LIMIT_REACHED）の応答で同じ判定を使う。
      expect(await upgradeAvailable(new Request(url, { headers: { authorization: 'Bearer fixture-session' } }), 'free')).toBe(true);
      expect(await upgradeAvailable(new Request(url, { headers: { authorization: 'Bearer fixture-session' } }), 'pro')).toBe(false);
    });

    it('アプリの Pro 会員（Bearer）には Pro の枠を出す', async () => {
      fixture.grants = [{ ...appleGrant, checkedAt: new Date(), expiresAt: new Date(Date.now() + 30 * 86400000), originalTransactionId: 'fixture-apple-tx' }];
      const response = await getCapabilitiesRoute(new Request(url, { headers: { authorization: 'Bearer fixture-session' } }));
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({
        plan: 'pro', session: 'member',
        features: { law_chat: { quota: { limit: APP_PRODUCT.limits.pro.law_chat } }, voice_fix: { available: true } },
      });
    });

    it('ウェブ（ブラウザ）は停止中に Pro を案内しない', async () => {
      if (paused) expect(await upgradeAvailable(new Request(url), 'free')).toBe(false);
      const response = await getCapabilitiesRoute(new Request(url));
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ plan: 'free', features: { law_chat: { quota: { limit: paused ? productPolicy.limits.pro.law_chat : productPolicy.limits.free.law_chat } }, voice_fix: { available: paused } } });
    });
  });
});
