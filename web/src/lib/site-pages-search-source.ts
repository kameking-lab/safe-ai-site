import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
/**
 * 横断検索（/search・⌘K）へ「機能・ツールの目的地ページ」を収載するためのブラウザ安全な射影源。
 *
 * 背景（発見性の穴）:
 *  これまで横断検索インデックス（{@link buildSearchIndex}）は条文・通達・判例・化学物質・
 *  事故・教育テーマ・用語・FAQ・標識・保護具・記事といった **コンテンツレコード** だけを収載し、
 *  サイトの主要な **目的地ページそのもの**（サイネージ・KY用紙・化学物質RA・作業環境測定・
 *  事故DB・法改正…）が横断検索から 0 件だった。⌘K の {@link QUICK_SHORTCUTS} は空クエリ時に
 *  4 件を出すだけで検索対象ではなく、「サイネージ」「KY」「作業環境測定」と機能名を打った現場
 *  ユーザーは目的の機能へ検索経由で着けなかった（サイドバー回遊のみが導線）。
 *
 * ポートフォリオ正本:
 *  Tier・役割・運用状態・8検索群は {@link FEATURE_PORTFOLIO} を正本とする。ポートフォリオにある
 *  検索可能な目的地を先に射影し、その後に既存 {@link FLAGSHIP_FEATURES} と
 *  {@link EXTRA_DESTINATION_PAGES} を補完する。これにより /risk・Visual KYT・自動化サンプルのように
 *  旧FLAGSHIP定義に無い主力/サンプルも検索でき、Tier 4 は検索へ混入しない。旧定義由来のページにも
 *  ポートフォリオメタデータを付け、未登録の公開補助ページはTier 2として明示的にフォールバックする。
 *
 * 幽霊URL 0:
 *  公開可否と実在ルートはベースパスで検査し、ナビの相談テーマや見出しはリンクに保持する。
 *  drift ガードで実在を機械固定する（`/industries/<slug>` は generateStaticParams の
 *  {@link INDUSTRY_CONTENT_SLUGS} に解決）。
 *
 * 補充（{@link EXTRA_DESTINATION_PAGES}）:
 *  FLAGSHIP ナビに載らないが **sitemap 収載済みで indexable な独立の目的地ページ** のうち、
 *  横断検索から 0 件だった高検索意図のハブ／ツールを少数だけ手当てで補う。ナビ正本を汚さずに
 *  検索の発見性だけを是正する（ナビ config は当班所有外）。件数は絞り、全 url が sitemap に実在
 *  することを drift ガードで固定＝幽霊URL 0・薄い/noindex ページの混入 0。
 *  収載対象は (a) 助成金ハブ／試算ツール、(b) 対象ユーザー4類型のペルソナ別実務ポータル
 *  （/for/<persona>＝現場監督・一人親方・安全担当・労働安全コンサルの立場名で引ける入口ハブ）、
 *  (c) 最新情報の入口＝新着情報ハブ（/whats-new）、(d) 現場記録ツールの束＝安全記録キット
 *  （/site-records）。いずれも機能名やトピック名では引けても「新着」「記録キット」等のハブ概念語で
 *  0 件だった独立ハブに限る。
 */
import { FEATURE_SHORTCUTS } from '@/config/feature-shortcuts';
import { FLAGSHIP_FEATURES } from '@/config/flagship-nav';
import {
  FEATURE_ROLE_LABELS,
  FEATURE_SEARCH_GROUP_LABELS,
  FEATURE_STATUS_LABELS,
  FEATURE_TIER_LABELS,
  getFeaturePortfolioLabels,
  getPortfolioFeatureByRoute,
  getSearchablePortfolioFeatures,
  type FeatureOperationalStatus,
  type FeaturePortfolioRole,
  type FeatureSearchGroup,
  type FeatureTier,
} from '@/config/feature-portfolio';
import { isPublicRouteAvailable } from '@/lib/public-content-policy';

/** 横断検索へ収載する目的地ページ 1 件（{@link SearchItem} と同形の軽量エントリ）。 */
export interface SitePageSearchEntry {
  id: string;
  title: string;
  subtitle: string;
  url: string;
  keywords: string[];
  tier: FeatureTier;
  role: FeaturePortfolioRole;
  status: FeatureOperationalStatus;
  searchGroup: FeatureSearchGroup;
  tierLabel: string;
  roleLabel: string;
  statusLabel: string;
  searchGroupLabel: string;
}

type SitePageSearchSeed = Pick<
  SitePageSearchEntry,
  'id' | 'title' | 'subtitle' | 'url' | 'keywords'
> & { searchGroup?: FeatureSearchGroup };

/** ハッシュ（#section）・クエリ（?q=）を除いたベースパスを返す。 */
function basePath(href: string): string {
  return href.replace(/[#?].*$/, '');
}

function inferSearchGroup(path: string): FeatureSearchGroup {
  if (
    path.startsWith('/law') ||
    path.startsWith('/laws') ||
    path.startsWith('/circular') ||
    path === '/chatbot' ||
    path === '/glossary'
  ) {
    return 'law';
  }
  if (path.startsWith('/accident') || path === '/whats-new') return 'accident';
  if (
    path.startsWith('/chemical') ||
    path.startsWith('/work-environment') ||
    path.startsWith('/asbestos')
  ) {
    return 'chemical';
  }
  if (path.startsWith('/education-certification')) return 'qualification';
  if (
    path.startsWith('/training/visual-ky') ||
    path.startsWith('/ky') ||
    path === '/pdf'
  ) {
    return 'kyt';
  }
  if (
    path.startsWith('/education') ||
    path.startsWith('/resources') ||
    path.startsWith('/heat-illness-prevention')
  ) {
    return 'education';
  }
  if (
    path.startsWith('/automation-examples') ||
    path.startsWith('/site-records') ||
    path.startsWith('/construction-calc')
  ) {
    return 'automation-sample';
  }
  return 'tool';
}

/**
 * 旧ナビ/補充ソースを含む全エントリへ、ポートフォリオの分類ラベルを付与する。
 * ポートフォリオ未登録の公開補助ページは Tier 2・実務支援・運用中として明示し、
 * ラベルが undefined/unknown になる状態を作らない。
 */
function withPortfolioMetadata(seed: SitePageSearchSeed): SitePageSearchEntry {
  const path = basePath(seed.url);
  const feature = getPortfolioFeatureByRoute(path);
  const tier: FeatureTier = feature?.tier ?? 2;
  const role: FeaturePortfolioRole = feature?.role ?? 'practical-support';
  const status: FeatureOperationalStatus =
    feature?.operationalStatus ?? 'operational';
  const searchGroup = feature?.searchGroup ?? seed.searchGroup ?? inferSearchGroup(path);
  const labels = feature
    ? getFeaturePortfolioLabels(feature)
    : {
        tier: FEATURE_TIER_LABELS[tier],
        role: FEATURE_ROLE_LABELS[role],
        status: FEATURE_STATUS_LABELS[status],
        searchGroup: FEATURE_SEARCH_GROUP_LABELS[searchGroup],
      };

  return {
    ...seed,
    keywords: [
      ...new Set([
        ...seed.keywords,
        labels.tier,
        labels.role,
        labels.status,
        labels.searchGroup,
      ]),
    ],
    tier,
    role,
    status,
    searchGroup,
    tierLabel: labels.tier,
    roleLabel: labels.role,
    statusLabel: labels.status,
    searchGroupLabel: labels.searchGroup,
  };
}

/** 現場で使われるタスク名を、該当する正規ツールURLだけに狭く付与する。 */
function taskSynonyms(path: string): string[] {
  return path === '/training/visual-ky'
    ? [
        '危険予知訓練',
        '危険予知活動',
        'KYT',
        'KYT4ラウンド',
        '4ラウンド',
        '4R',
        '1R',
        '2R',
        '3R',
        '指差し呼称',
        'イラストKYT',
      ]
    : path === '/ky/paper'
    ? [
        'KY用紙',
        'KYシート',
        '危険予知活動表',
        '危険予知訓練',
        'KYT',
        'KYT4ラウンド',
        '4ラウンド',
        '4R',
        '1R',
        '2R',
        '3R',
        '指差し呼称',
        'KY作成',
        'KY印刷',
      ]
    : path === '/ky-examples'
      ? [
          'KY用紙',
          'KYシート',
          '危険予知活動表',
          '危険予知訓練',
          'KYT',
          'KYT4ラウンド',
          '4ラウンド',
          '4R',
          '1R',
          '2R',
          '3R',
          '指差し呼称',
          'KY例',
          'KY事例',
          'KYモデルケース',
        ]
    : path === '/accidents'
      ? [
          '労働災害事例',
          '事故',
          '事故の型',
          '災害の種類',
          '墜落',
          '転落',
          '墜落・転落',
          '転倒',
          'フォークリフト',
          '無資格',
          '公式事故検索',
        ]
    : path === '/education-certification/finder'
      ? [
          '資格',
          '法定教育',
          '特別教育',
          '技能講習',
          '職長教育',
          '作業主任者',
          '就業制限',
          'フォークリフト',
          '酸素欠乏危険作業',
          'アーク溶接',
        ]
    : path === '/accident-news'
      ? [
          '労災事故速報',
          '事故ニュース',
          '直近事故',
          '報道',
          '公表日時',
          '出典媒体',
          '重大災害',
          '事故の型',
          '墜落',
          '転落',
          '墜落・転落',
        ]
    : path === '/fatal-accidents'
      ? [
          '死亡事故データベース',
          '死亡災害',
          '重大災害',
          '事故の型',
          '災害の種類',
          '墜落',
          '転落',
          '墜落・転落',
          '出典',
          '出典区分',
          'データセット出典',
        ]
    : path === '/heat-illness-prevention'
      ? [
          '熱中症',
          '熱中症予防',
          '熱中症教育',
          '熱中症 予防教育',
          '暑さ指数',
          'WBGT',
          'クールワークキャンペーン',
          '緊急時対応',
        ]
    : [];
}

/**
 * FLAGSHIP ナビに載らないが sitemap 収載済み・indexable な独立目的地ページの手当て補充。
 *
 * ここに載せるのは「機能名で引けるが具体トピック名で 0 件だった」高検索意図のハブ／ツールに限る。
 * title/subtitle/keywords は所有ページ（当班は本文を触らない）の metadata・見出しに準拠し、
 * data を写経・捏造しない（例: 個別助成金の金額・条件は載せず、ページが自ら advertise する
 * 制度名のみ keyword 化）。全 url が sitemap に実在することを drift ガードで固定する。
 */
export const EXTRA_DESTINATION_PAGES: SitePageSearchSeed[] = [
  ...FEATURE_SHORTCUTS.map(({ label, route, userValue, keywords, searchGroup }) => ({
    id: `page-${route}`,
    title: label,
    subtitle: userValue,
    url: route,
    keywords: [label, ...keywords],
    searchGroup,
  })),
  {
    // 助成金・補助金ガイド（/subsidies）。中小企業/一人親方の安全投資に直結する高検索意図の
    // 独立ハブだが FLAGSHIP ナビ非掲載＝「助成金」「補助金」で横断検索が 0 件だった。
    // keyword の制度名はページ metadata description が自ら列挙する 3 制度に準拠（写経・捏造なし）。
    id: 'page-/subsidies',
    title: '助成金・補助金ガイド',
    subtitle: '中小企業の労働安全投資に使える公的助成金・補助金と労災の経済損失試算',
    url: '/subsidies',
    keywords: [
      '助成金',
      '補助金',
      '支援金',
      '給付金',
      '中小企業',
      '一人親方',
      '安全投資',
      'エイジフレンドリー補助金',
      '働き方改革推進支援助成金',
      '建退共',
    ],
  },
  {
    // 助成金 支給額試算ツール（/subsidies/calculator）。業種・人数・施策から概算支給額を試算。
    id: 'page-/subsidies/calculator',
    title: '助成金 支給額試算ツール',
    subtitle: '業種・人数・施策から申請できる助成金と概算支給額を試算',
    url: '/subsidies/calculator',
    keywords: ['助成金', '補助金', '試算', 'シミュレーション', '支給額', '受給', '計算'],
  },
  {
    // 新着情報ハブ（/whats-new）。法改正・労災の月次速報・厚労省通達・関連報道を新着順に
    // 一元表示する daily 更新（sitemap priority 0.85・changeFrequency daily）の indexable ハブだが、
    // FLAGSHIP ナビ非掲載＝「新着」「更新情報」「速報」と**最新情報の入口**を探した現場ユーザーが
    // 0 件だった発見性の穴。keyword はページ metadata（title/description）が自ら advertise する
    // ハブ概念語（新着・更新情報・速報・RSS）のみに絞り、「法改正」「通達」の裸クエリは入れない
    // ＝法改正レコード(revision)・通達(notice)の権威クエリを汚さない（ペルソナ/機能ページと同方針）。
    id: 'page-/whats-new',
    title: '新着情報ハブ',
    subtitle: '法改正・労災速報・通達・報道を新着順に一元表示（出典リンク付き・' + (PUBLIC_COMMERCE_PAUSED ? '' : '無料・') + 'RSS対応）',
    url: '/whats-new',
    keywords: ['新着情報', '新着', '更新情報', '最新情報', '速報', '一元表示', 'RSS'],
  },
  {
    // 現場の安全記録キット（/site-records）。受入教育記録・KY用紙・安全工程打合せ書・WBGT記録簿など
    // 現場で日々／定期に作る安全記録ツールを束ねる indexable ハブ（sitemap 収載済み）だが、配下の
    // 個別ツール（/ky/paper 等）はナビ掲載でもハブ自体は FLAGSHIP 非掲載＝「記録キット」「安全記録」
    // 「帳票」と**記録ツールの束**を探した現場監督・安全担当・一人親方が 0 件だった発見性の穴。
    // keyword はページ metadata が advertise する umbrella 語のみに絞り、KY/WBGT 等の個別ツール名は
    // 入れない（各ツールは自ページへ解決するため二重化しない）。
    id: 'page-/site-records',
    title: '現場の安全記録キット',
    subtitle: '受入教育・KY・打合せ書・WBGT記録など現場の安全記録をまとめて作成・印刷・保存',
    url: '/site-records',
    keywords: ['記録キット', '現場記録', '安全記録', '記録簿', '帳票', '現場帳票'],
  },
  {
    id: 'page-/guides/chemical-ra-create-simple',
    title: 'SDSの読み方と化学物質リスクアセスメントの使い方ガイド',
    subtitle: 'SDSのCAS番号・含有率を見ながら作業条件を選び、吸入・経皮吸収・爆発火災のリスクレベルをその場で判定する手順',
    url: '/guides/chemical-ra-create-simple',
    searchGroup: 'chemical',
    keywords: [
      'SDS',
      '安全データシート',
      'SDSの読み方',
      'SDS 読み方',
      '16項目',
      'CREATE-SIMPLE',
      '化学物質リスクアセスメント',
    ],
  },
  // ペルソナ別 実務ポータル（/for/<persona>）。当サイトの対象ユーザー4類型（現場監督/一人親方/
  // 安全担当/労働安全コンサル）ごとに、その立場で必要な機能・法令・ツールを集約する高優先度
  // （sitemap priority 0.85〜0.9）の自己canonical・indexable な独立ハブ。FLAGSHIP ナビには載らず、
  // 横断検索(/search・⌘K)からは 0 件だった＝「一人親方」「職長」「社労士」と**自分の立場名**で
  // 探した対象ユーザーが、自分専用の入口ハブへ検索経由で着けない発見性の穴（#561 等と同型）。
  // keywords は各ページ metadata の title/description が自ら advertise する**立場・役割名のみ**に絞り、
  // 墜落/足場/化学物質等のハザード語や法令名は入れない＝条文・通達の権威クエリを汚さない
  // （保護具/機能ページ/疾患ガイドと同方針）。feature 扱いで既存カテゴリへ収載＝新規タブ追加なし。
  {
    id: 'page-/for/construction',
    title: '建設業の安全衛生ポータル',
    subtitle: '職長・元請担当・現場代理人が、今日のリスク、KY、法令、記録を確認する入口',
    url: '/for/construction',
    keywords: ['建設業', '建設', '職長', '元請', '現場代理人', '現場監督', '施工管理'],
  },
  {
    id: 'page-/for/solo',
    title: '一人親方の安全衛生ポータル',
    subtitle: '一人親方が、今日のリスク、一人KY、資格条件、公式資料を確認する入口',
    url: '/for/solo',
    keywords: ['一人親方', '個人事業主', 'フリーランス', '特別加入', '一人KY'],
  },
  {
    id: 'page-/for/manager',
    title: '企業の安全衛生担当者ポータル',
    subtitle: '安全衛生担当者が、リスク、資格条件、記録、法令原文を確認する入口',
    url: '/for/manager',
    keywords: ['安全衛生担当', '安全衛生担当者', '衛生管理者', '総務', '人事', '安全委員会', '衛生委員会', '事業者'],
  },
  {
    id: 'page-/for/consultant',
    title: '専門家向けポータル',
    subtitle: '専門家が、法令原文、事故、化学物質、現場記録を横断確認する入口',
    url: '/for/consultant',
    keywords: ['労働安全コンサルタント', '社会保険労務士', '社労士', '中小企業診断士', '診断士', '顧問', '専門家'],
  },
];

/**
 * ポートフォリオ、{@link FLAGSHIP_FEATURES}、補充ページを目的地検索へ射影する。
 *
 * - ポートフォリオ: 検索可能なTier 1〜3を先勝ちで収載。Tier 4は収載しない。
 * - 主要機能: title=ナビ表示ラベル（現場が打つ機能名）、subtitle=カード見出し（cardTitle）。
 * - 配下機能（subItems）: title=配下ラベル、subtitle=配下説明（無ければ親の cardTitle）。
 * - リンク先の完全一致で重複除去。主要機能は subItems より
 *   先に走査されるため、ポートフォリオの役割・状態・名称が優先される。
 */
export function getSitePageSearchEntries(): SitePageSearchEntry[] {
  const byUrl = new Map<string, SitePageSearchEntry>();

  for (const feature of getSearchablePortfolioFeatures()) {
    const p = basePath(feature.route);
    if (!isPublicRouteAvailable(p) || byUrl.has(p)) continue;
    byUrl.set(
      p,
      withPortfolioMetadata({
        id: `page-${p}`,
        title: feature.label,
        subtitle: feature.userValue,
        url: p,
        keywords: [
          feature.label,
          feature.currentRole,
          ...feature.keywords,
          ...taskSynonyms(p),
        ],
      }),
    );
  }

  for (const f of FLAGSHIP_FEATURES) {
    const mainPath = basePath(f.href);
    if (isPublicRouteAvailable(mainPath) && !byUrl.has(mainPath)) {
      byUrl.set(
        mainPath,
        withPortfolioMetadata({
          id: `page-${mainPath}`,
          title: f.label,
          subtitle: f.cardTitle,
          url: mainPath,
          keywords: [
            f.label,
            f.cardTitle,
            f.cardDescription,
            ...taskSynonyms(mainPath),
          ],
        }),
      );
    }
    for (const sub of f.subItems) {
      const { href } = sub;
      const p = basePath(href);
      if (!isPublicRouteAvailable(p) || byUrl.has(href)) continue;
      byUrl.set(
        href,
        withPortfolioMetadata({
          id: `page-${href}`,
          title: sub.label,
          subtitle: sub.description ?? f.cardTitle,
          url: href,
          keywords: [
            sub.label,
            sub.description ?? f.cardTitle,
            f.label,
            ...taskSynonyms(p),
          ],
        }),
      );
    }
  }
  // 補充分は最後に載せ、パス衝突時はポートフォリオ/ナビ正本を優先（先勝ち）。
  for (const extra of EXTRA_DESTINATION_PAGES) {
    const p = basePath(extra.url);
    if (!isPublicRouteAvailable(p)) continue;
    if (byUrl.has(p)) continue;
    byUrl.set(p, withPortfolioMetadata({ ...extra, url: p }));
  }
  return [...byUrl.values()];
}
