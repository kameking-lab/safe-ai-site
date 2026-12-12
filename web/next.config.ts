import type { NextConfig } from "next";

// GA4 (gtag.js) loads from www.googletagmanager.com and beacons to
// www.google-analytics.com / *.analytics.google.com. AdSense loads from
// pagead2.googlesyndication.com and renders ad iframes from
// googleads.g.doubleclick.net and tpc.googlesyndication.com.
// Vercel Previewまたは明示したローカルstagingでは、検索流入と外部副作用を
// productionから分離する。SAFE_AI_STAGING_MODEは権限を減らす方向にしか働かない。
const PREVIEW_SAFETY_MODE =
  process.env.VERCEL_ENV === "preview" ||
  process.env.SAFE_AI_STAGING_MODE?.trim().toLowerCase() === "true";

const nextConfig: NextConfig = {
  // Long-running local visual audits may keep the default .next dev server
  // alive. Final gates can opt into an isolated, ignored build directory
  // without changing Vercel/CI defaults.
  distDir: process.env.NEXT_DIST_DIR?.trim() || ".next",
  // 4,000超の静的ページ生成で論理CPU数をそのままworker化すると、
  // ローカル/CIのメモリ上限でbuild workerが不安定終了するため上限を固定する。
  experimental: {
    cpus: 4,
    // 運営者情報の原文を本番のサーバー用ソースマップに複製しない。
    serverSourceMaps: false,
  },
  // Browser privacy regression tests use a registrable local domain so host-only
  // and root-domain cookies can be exercised through the real dev server.
  allowedDevOrigins:
    process.env.NODE_ENV === "production" ? [] : ["app.localtest.me"],
  // pdfjs-dist はブラウザ専用。canvas モジュールを無効化してSSRビルドエラーを防ぐ
  webpack: (config) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (config.resolve as any).alias["canvas"] = false;
    return config;
  },
  // Vercel側がmonorepo rootをoutputFileTracingRootとして注入する。
  // turbopack.rootをweb/へ固定すると両者が不一致になり、whole-project trace
  // 警告と過剰なfunction同梱を招くため、root選択はNext/Vercelへ委ねる。
  // 既存webpack aliasとNext 16を併用する宣言として空設定は必要。
  turbopack: {},
  // /admin/status が同階層の report.md をサーバ読込するため明示的にトレース
  outputFileTracingIncludes: {
    "/admin/status": ["./src/app/admin/status/report.md"],
    "/api/safety-images/*/download": [
      "./src/assets/safety-image-library/fonts/NotoSansCJKjp-Bold.otf",
      "./src/assets/safety-image-library/fonts/NotoSansCJKsc-Bold.otf",
      "./src/assets/safety-image-library/fonts/NotoSans-Bold.ttf",
      "./public/mascot/mascot-head-256.png",
      "./node_modules/@resvg/resvg-wasm/**/*",
      "./node_modules/sharp/**/*",
      "./node_modules/@img/sharp-linux-x64/**/*",
      "./node_modules/@img/sharp-libvips-linux-x64/**/*",
    ],
  },
  // Prisma clientはengineType=libraryかつdatasource=PostgreSQL。native library
  // engine（.prisma/client/query_engine-* / libquery_engine-*）は必ず保持し、
  // 使用しないWASM query engine/compilerの全DB方言だけをfunctionから除外する。
  // 認証・DB routeのnative runtimeを壊さず、traceの反復同梱を抑える。
  outputFileTracingExcludes: {
    "/*": [
      "./node_modules/.prisma/client/query_engine_bg.*",
      "./node_modules/.prisma/client/wasm-*.mjs",
      "./node_modules/@prisma/client/runtime/query_engine_bg.*",
      "./node_modules/@prisma/client/runtime/query_compiler_bg.*",
      "./node_modules/@prisma/client/runtime/wasm-compiler-edge.*",
      "./node_modules/@prisma/client/runtime/wasm-engine-edge.*",
    ],
  },
  // 画像最適化（AVIF/WebP）
  images: {
    formats: ["image/avif", "image/webp"],
  },
  // 本番では通常ログだけ除去し、障害検知に必要なwarn/errorは残す。
  // 各呼出し側はPII・秘密値を含めない構造化メタデータだけを渡す。
  compiler: {
    removeConsole:
      process.env.NODE_ENV === "production"
        ? { exclude: ["error", "warn"] }
        : false,
  },
  // Browser向けsource mapはソース本文と内部パスを公開するため配信しない。
  // 本番シンボリケーションは、将来、非公開アップロード方式で導入する。
  productionBrowserSourceMaps: false,
  // 直感URL（短い・単数形・別表記・日英両パターン）から正規ページへの恒久リダイレクト
  async redirects() {
    return [
      // Apex → www canonical (301 for unambiguous SEO consolidation; Vercel's
      // default apex alias responds with 307 Temporary which weakens the signal).
      {
        source: "/:path*",
        has: [{ type: "host", value: "anzen-ai-portal.jp" }],
        destination: "https://www.anzen-ai-portal.jp/:path*",
        statusCode: 301,
      },
      // 旧Vercelドメイン → 本番カスタムドメインへの恒久転送
      {
        source: "/:path*",
        has: [{ type: "host", value: "safe-ai-site.vercel.app" }],
        destination: "https://www.anzen-ai-portal.jp/:path*",
        permanent: true,
      },
      // フィードバック → コンテクスト付きお問い合わせ
      {
        source: "/feedback",
        destination: "/contact?category=demo",
        permanent: true,
      },
      // 計算の入口を現行一覧へ統合。入力方式が異なる旧個別URLは互換性を保つ。
      { source: "/construction-calc", destination: "/tools/construction-calculators", permanent: true },
      // 廃止・移動ページ
      { source: "/cases", destination: "/", permanent: true },
      { source: "/cases/:slug", destination: "/", permanent: true },
      { source: "/bear-map", destination: "/risk", permanent: true },
      // 旧受託案内と法人問い合わせの後継。現行 /services/automation は転送しない。
      { source: "/services", destination: "/services/automation", permanent: true },
      { source: "/enterprise/contact", destination: "/contact", permanent: true },
      // #282 で管理領域へ移した監査資料。認証・noindex は転送先で維持する。
      ...[
        "brand-consistency",
        "content-quality-cleanup",
        "news-feed-stats",
        "p1-batch-plan",
        "p2-batch-plan",
        "p3-batch-plan",
        "post-2week-regression",
        "review-dashboard",
      ].map((slug) => ({
        source: `/audits/${slug}`,
        destination: `/admin/audits/${slug}`,
        permanent: true,
      })),
      // 英語短縮形・単数形
      { source: "/chat", destination: "/chatbot", permanent: true },
      { source: "/law", destination: "/laws", permanent: true },
      { source: "/accident", destination: "/accidents", permanent: true },
      {
        source: "/equipment-search",
        destination: "/equipment-finder",
        permanent: true,
      },
      // /quiz・/exam-quiz は後継なしで廃止済み。転送・公開しない。
      { source: "/e-learn", destination: "/e-learning", permanent: true },
      { source: "/elearning", destination: "/e-learning", permanent: true },
      { source: "/support", destination: "/contact", permanent: true },
      { source: "/help", destination: "/contact", permanent: true },
      { source: "/price", destination: "/pricing", permanent: true },
      // /faq now has its own page — redirect removed
      // 安全日誌（日本語2パターン）
      {
        source: "/anzen-nisshi",
        destination: "/safety-diary",
        permanent: true,
      },
      {
        source: "/anzen-eisei-nisshi",
        destination: "/safety-diary",
        permanent: true,
      },
      // 法改正（英語・日本語）
      { source: "/regulations", destination: "/laws", permanent: true },
      { source: "/houkaisei", destination: "/laws", permanent: true },
      // 事故DB（英語・日本語）
      { source: "/news", destination: "/accidents", permanent: true },
      { source: "/jiko", destination: "/accidents", permanent: true },
      // 化学物質DB
      {
        source: "/chemical-search-db",
        destination: "/chemical-database",
        permanent: true,
      },
      {
        source: "/kagaku-bushitsu",
        destination: "/chemical-ra",
        permanent: true,
      },
      // サイネージ
      { source: "/safety-signage", destination: "/signage", permanent: true },
      // KY（危険予知の日本語フルネーム）
      { source: "/kiken-yochi", destination: "/ky", permanent: true },
      // 廃止ページ → 近接ページへ転送
      { source: "/partnership", destination: "/contact", permanent: true },
      // /wizard archived per content-quality audit C-3 (PR #182,
      // docs/content-quality-audit-2026-05-16.md). The 4-step compliance
      // wizard overlapped with /strategy/plan-generator. compliance-matrix.json
      // is preserved in data/ for future reuse by the plan generator.
      {
        source: "/wizard",
        destination: "/strategy/plan-generator",
        permanent: true,
      },
      {
        source: "/wizard/result",
        destination: "/strategy/plan-generator",
        permanent: true,
      },
      // F-010 B縮小: 旧日誌URLは各pageのpermanentRedirectで入力用紙へ統合する。
      // page側に集約し、旧URLへ付いた絞り込み条件も引き継ぐ。
      // P0-008 (usability-audit-2026-05-24): /qa-knowledge を /faq に統合。
      // 投稿募集ランディング(119行・実投稿0件・コンサル監修コメント無し)を削除し、
      // 同一意図(=Q&Aで疑問解決)を満たす /faq 200問 (法令タグ付き) へ恒久転送。
      { source: "/qa-knowledge", destination: "/faq", permanent: true },
      // P0-002改 (usability-audit-day2-2026-05-24): /community-cases を削除。
      // サーバメモリのみで投稿が永続化されない実装不全 + サイト中核コンセプト
      // 「現場のめんどくさいを解決する(現場に投稿させるのは禁止)」と矛盾するため
      // 機能ごと廃止。シード4件は事故事例DB(/accidents)に相当するため恒久転送。
      {
        source: "/community-cases",
        destination: "/accidents",
        permanent: true,
      },
      {
        source: "/community-cases/:path*",
        destination: "/accidents",
        permanent: true,
      },
      // P0-011 (usability-audit-day2): /laws/notices-precedents (通達+判例30件)を
      // /circulars (1069通達 DB) に統合。判例30件は court-precedents-list で
      // /circulars 下部に表示するように移植済み。
      {
        source: "/laws/notices-precedents",
        destination: "/circulars",
        permanent: true,
      },
    ];
  },
  // セキュリティ・キャッシュヘッダー
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          // 2 years + includeSubDomains + preload is the canonical config
          // required by hstspreload.org for the Chrome HSTS Preload List.
          // Site owner must submit the domain at https://hstspreload.org/
          // separately; this header only makes the site eligible.
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(self), geolocation=(self)",
          },
        ],
      },
      // The no-JavaScript chatbot response is a self-contained form. Its
      // question and memory-only conditions must never be sent as a referrer;
      // keep this path-specific rule after the site-wide default.
      {
        source: "/api/chatbot/no-script",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          {
            key: "Cache-Control",
            value: "private, no-store, max-age=0, must-revalidate",
          },
          { key: "X-Robots-Tag", value: "noindex, follow, noarchive" },
        ],
      },
      ...(PREVIEW_SAFETY_MODE
        ? [
            {
              source: "/(.*)",
              headers: [
                {
                  key: "X-Robots-Tag",
                  value: "noindex, nofollow, noarchive",
                },
                {
                  key: "X-Safe-AI-Preview-Mode",
                  value: "dry-run",
                },
              ],
            },
            {
              source: "/sw.js",
              headers: [
                {
                  key: "Cache-Control",
                  value: "private, no-store, max-age=0",
                },
              ],
            },
          ]
        : []),
      // robots.txt: PR #233 で s-maxage=0 (即時反映目的) を強制していたが、
      // Disallow ルールは安定したため通常の 24h CDN キャッシュへ復元。
      // クローラ毎回の Function Invocation を抑制（docs/perf/edge-isr-followup-2026-05-19.md）。
      {
        source: "/robots.txt",
        headers: [
          {
            key: "Cache-Control",
            value:
              "public, max-age=3600, s-maxage=86400, stale-while-revalidate=3600",
          },
        ],
      },
      // /audits/* (公開維持の読み物 6フォルダ) は静的レポートページ。CDNに24時間キャッシュ。
      // 内部監査資料 8フォルダは P0-013 (usability-audit-day3) で /admin/audits/ に移管済。
      {
        source: "/audits/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=86400, stale-while-revalidate=3600",
          },
        ],
      },
      // すべての管理画面は認証応答を共有キャッシュへ保存せず、検索対象にしない。
      {
        source: "/admin/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "private, no-store, max-age=0, must-revalidate",
          },
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
        ],
      },
      // メール相談はserver-only宛先から下書きを生成するため、共有cache・referrer・検索登録を止める。
      {
        source: "/contact/automation-email/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "private, no-store, max-age=0, must-revalidate",
          },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
        ],
      },
      // /admin/audits/* — 内部監査資料 (noindex 必須)。CDN キャッシュは短時間 (頻繁更新)
      {
        source: "/admin/audits/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "private, max-age=0, must-revalidate",
          },
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
        ],
      },
      // サイネージAPIは /signage 画面から頻繁ポーリングされるため短時間CDNキャッシュで重複呼び出しを削減
      {
        source: "/api/signage-data",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
      {
        source: "/api/signage-weather",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=300, stale-while-revalidate=60",
          },
        ],
      },
      {
        source: "/api/signage/jma",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
      // Note: /_next/static/* は Next.js が自動的に immutable な Cache-Control を設定するため
      // 明示的なオーバーライドは不要（指定すると build 警告が出る）
    ];
  },
  serverExternalPackages: [
    "@google-analytics/data",
    "@grpc/grpc-js",
    "google-gax",
    "google-auth-library",
  ],
};

// build-trigger: include audit page from PR #235 (2026-05-17)
export default nextConfig;
