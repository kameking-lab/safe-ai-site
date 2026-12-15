import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import { SITE_NAME, SITE_URL } from "@/lib/seo-metadata";
import { JsonLdClient } from "@/components/json-ld-client";

type Schema = Record<string, unknown>;

/** ロゴ画像（180x180）への絶対URL。複数スキーマの logo/ImageObject で共有。 */
const LOGO_URL = `${SITE_URL}/apple-touch-icon.png`;
const SAFE_ORGANIZATION_DESCRIPTION =
  "労働安全衛生の一次資料、現場リスク、KY、事故、化学物質を、出典と確認状態を示しながら扱う運用ポータル。AIは補助であり、公式資料と人による確認を優先します。";
const SAFE_WEBSITE_DESCRIPTION =
  "法令・事故・KY・化学物質・気象を横断し、一次資料と確認状態へ到達するための労働安全衛生ポータル。";

/**
 * サイトの主要エンティティ（Organization / WebSite）の安定 @id。
 * 全ページの <head> で Organization と WebSite を別々に出力しているため、
 * 両者を @id で同定し WebSite→Organization（publisher）を参照で結ぶことで、
 * 検索エンジンが「同一の発行主体」として重複なくエンティティグラフを構築できる
 * （publisher/author を各所でインライン再宣言する重複ノードを 1 つの正準ノードへ集約）。
 * フラグメント（#organization / #website）は URL に依存する安定識別子。
 */
export const ORG_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

/** JSON-LD内の文字列でscript要素を閉じられないようHTML-significant文字をUnicode escapeする。 */
export function serializeJsonLd(schema: unknown): string {
  // Page-specific schemas and nested graphs all pass through this serializer.
  const omitPricing = (key: string, value: unknown) =>
    ["offers", "isAccessibleForFree", "price", "priceCurrency", "priceSpecification"].includes(key)
      ? undefined : value;
  return JSON.stringify(schema, PUBLIC_COMMERCE_PAUSED ? omitPricing : undefined)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export function JsonLd({ schema }: { schema: Schema | Schema[] }) {
  return <JsonLdClient serialized={serializeJsonLd(schema)} />;
}

export function organizationSchema(): Schema {
  const schema: Schema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORG_ID,
    name: SITE_NAME,
    url: SITE_URL,
    logo: {
      "@type": "ImageObject",
      url: LOGO_URL,
      width: 180,
      height: 180,
    },
    description:
      "労働安全衛生の現場運用を支援するポータルサービス。法改正情報・事故データベース・KY用紙・Eラーニング・AIチャットボットを提供。",
    knowsAbout: [
      "労働安全衛生",
      "建設業安全管理",
      "製造業安全管理",
      "リスクアセスメント",
      "化学物質管理",
      "AIシステム開発",
    ],
    // sameAs は「外部の権威ある同一エンティティ表現（公式SNS・Wikipedia・法人登記等）」を
    // 列挙するプロパティ。自サイト URL を指す自己参照は同定価値ゼロ（バリデータの smell）で、
    // 外部プロフィールが未整備の現状は付与しない（将来の公式アカウント整備時に追加する）。
  };
  return { ...schema, description: SAFE_ORGANIZATION_DESCRIPTION };
}

export function webSiteSchema(): Schema {
  const schema: Schema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: SITE_NAME,
    alternateName: "安全AI",
    url: SITE_URL,
    description:
      "労働安全衛生の現場運用ポータル。法改正・リスク管理・KY用紙・Eラーニングをまとめて確認。",
    // WebSite の発行主体を Organization ノード（@id）へ参照で結ぶ。インライン再宣言せず
    // 正準 Organization ノードへ集約し、両エンティティを 1 つのグラフとして同定させる。
    publisher: { "@id": ORG_ID },
    // author も別 url（/about）のインライン Organization ではなく正準 @id 参照へ集約し、
    // publisher と同一の Organization ノードへ同定する（別ノードへの分裂を防ぐ）。
    author: { "@id": ORG_ID },
  };
  return { ...schema, description: SAFE_WEBSITE_DESCRIPTION };
}

// Article / NewsArticle / WebApplication が author・publisher・provider として共有する
// 組織参照。@id を付し、全ての発行主体ノードを正準 Organization ノード（ORG_ID）へ
// 同定する（各所のインライン再宣言が別ノードに分裂するのを防ぐ）。
const PUBLISHER_REF = {
  "@type": "Organization",
  "@id": ORG_ID,
  name: SITE_NAME,
  url: SITE_URL,
  logo: {
    "@type": "ImageObject",
    url: LOGO_URL,
  },
} as const;

/**
 * 正準 Organization / WebSite ノードへの軽量参照（ロゴ無し）。
 * provider / creator / isPartOf として自サイト組織・サイトを指す低頻度スキーマ
 * （Service・Course・Dataset・Quiz・DataCatalog・QAPage 等）が、name/url を
 * インライン再宣言して別ノードへ分裂するのを防ぎ、@id で ORG_ID / WEBSITE_ID の
 * 正準ノードへ集約する（PUBLISHER_REF＝ロゴ付き発行主体ノードと同じ @id を共有）。
 */
const ORG_REF = {
  "@type": "Organization",
  "@id": ORG_ID,
  name: SITE_NAME,
  url: SITE_URL,
} as const;

const WEBSITE_REF = {
  "@type": "WebSite",
  "@id": WEBSITE_ID,
  name: SITE_NAME,
  url: SITE_URL,
} as const;

const DEFAULT_OG_IMAGE = `${SITE_URL}/api/og`;

export function articleListSchema(
  items: { headline: string; datePublished: string; url: string; description?: string; image?: string }[]
): Schema {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: items.slice(0, 10).map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Article",
        headline: item.headline,
        datePublished: item.datePublished,
        url: item.url,
        image: item.image ?? DEFAULT_OG_IMAGE,
        ...(item.description ? { description: item.description } : {}),
        author: PUBLISHER_REF,
        publisher: PUBLISHER_REF,
      },
    })),
  };
}

/**
 * Single NewsArticle schema for individual article pages.
 * Google Discover prefers NewsArticle over Article when content is
 * timely/news-style; safety-law commentary and accident analysis fit
 * that mold. Wider 16:9 image (>=1200px) and inLanguage tagging are
 * required for Top Stories eligibility.
 */
export function newsArticleSchema(input: {
  headline: string;
  description: string;
  url: string;
  datePublished: string;
  dateModified: string;
  authorName: string;
  authorUrl?: string;
  image?: string;
  inLanguage?: string;
  keywords?: string[];
  articleSection?: string;
}): Schema {
  const {
    headline,
    description,
    url,
    datePublished,
    dateModified,
    image,
    inLanguage = "ja",
    keywords,
    articleSection,
  } = input;
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline,
    description,
    url,
    datePublished,
    dateModified,
    inLanguage,
    ...(image ? { image: [image] } : {}),
    ...(keywords && keywords.length ? { keywords: keywords.join(", ") } : {}),
    ...(articleSection ? { articleSection } : {}),
    author: PUBLISHER_REF,
    publisher: {
      "@type": "Organization",
      "@id": ORG_ID,
      name: SITE_NAME,
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: LOGO_URL,
        width: 180,
        height: 180,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
  };
}

export function newsArticleListSchema(
  items: { headline: string; datePublished: string; url: string; description?: string; image?: string }[]
): Schema {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: items.slice(0, 10).map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "NewsArticle",
        headline: item.headline,
        datePublished: item.datePublished,
        url: item.url,
        image: item.image ?? DEFAULT_OG_IMAGE,
        ...(item.description ? { description: item.description } : {}),
        author: PUBLISHER_REF,
        publisher: PUBLISHER_REF,
      },
    })),
  };
}

export function serviceSchema(input: {
  name: string;
  description: string;
  url: string;
  serviceType: string;
  priceFrom?: number;
  priceCurrency?: string;
}): Schema {
  const { name, description, url, serviceType, priceFrom, priceCurrency = "JPY" } = input;
  const provider = ORG_REF;
  const offers = !PUBLIC_COMMERCE_PAUSED && priceFrom
    ? {
        offers: {
          "@type": "Offer",
          price: priceFrom,
          priceCurrency,
          priceSpecification: {
            "@type": "PriceSpecification",
            price: priceFrom,
            priceCurrency,
            valueAddedTaxIncluded: false,
          },
          availability: "https://schema.org/InStock",
        },
      }
    : {};
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name,
    description,
    url,
    serviceType,
    provider,
    areaServed: { "@type": "Country", name: "Japan" },
    ...offers,
  };
}

export function howToSchema(input: {
  name: string;
  description: string;
  url?: string;
  totalTime?: string;
  steps: { name: string; text: string; url?: string }[];
}): Schema {
  const { name, description, url, totalTime, steps } = input;
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name,
    description,
    ...(url ? { url } : {}),
    ...(totalTime ? { totalTime } : {}),
    step: steps.map((s, i) => ({
      "@type": "HowToStep",
      position: i + 1,
      name: s.name,
      text: s.text,
      ...(s.url ? { url: s.url } : {}),
    })),
  };
}

export function breadcrumbSchema(items: { name: string; url: string }[]): Schema {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: it.url,
    })),
  };
}

// 個別の編集確認記録がある場合も、第三者検証できない個人資格を推測せず、
// 発行主体である編集組織への参照だけを付ける。
const EDITORIAL_CONTRIBUTOR: Schema = ORG_REF;

export function legalDocumentSchema(input: {
  url: string;
  title: string;
  noticeNumber: string | null;
  issuer: string | null;
  issuedDate: string | null;
  description: string;
  legislationApplies?: string;
  /** 個別文書の監修記録が存在する場合だけ true にする。 */
  reviewedBySupervisor?: boolean;
}): Schema {
  return {
    "@context": "https://schema.org",
    "@type": "LegalDocument",
    name: input.title,
    headline: input.title,
    url: input.url,
    description: input.description,
    ...(input.noticeNumber ? { identifier: input.noticeNumber } : {}),
    ...(input.issuedDate ? { datePublished: input.issuedDate } : {}),
    ...(input.issuer
      ? {
          author: {
            "@type": "Organization",
            name: input.issuer,
          },
          publisher: {
            "@type": "Organization",
            name: input.issuer,
          },
        }
      : {}),
    ...(input.legislationApplies
      ? { legislationApplies: input.legislationApplies }
      : {}),
    ...(input.reviewedBySupervisor
      ? { contributor: EDITORIAL_CONTRIBUTOR }
      : {}),
    inLanguage: "ja",
  };
}

/**
 * 汎用 WebPage スキーマ。トップレベルページ（/services, /pricing 等）に使う。
 * BreadcrumbList と組み合わせて配列で渡す想定。
 */
export function webPageSchema(input: {
  name: string;
  description: string;
  url: string;
  inLanguage?: string;
  datePublished?: string;
  dateModified?: string;
  keywords?: string[];
  /** 個別の編集確認記録がある場合に編集組織をcontributorとして付与する。 */
  contributor?: boolean;
}): Schema {
  const { name, description, url, inLanguage = "ja", datePublished, dateModified, keywords, contributor } = input;
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name,
    description,
    url,
    inLanguage,
    isPartOf: WEBSITE_REF,
    publisher: ORG_REF,
    ...(datePublished ? { datePublished } : {}),
    ...(dateModified ? { dateModified } : {}),
    ...(keywords && keywords.length ? { keywords: keywords.join(", ") } : {}),
    ...(contributor ? { contributor: EDITORIAL_CONTRIBUTOR } : {}),
  };
}

/**
 * FAQPage スキーマ。/qa-knowledge のような Q&A ページで使う。
 */
export function faqPageSchema(
  qa: { question: string; answer: string }[],
  opts?: { contributor?: boolean }
): Schema {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: qa.slice(0, 20).map((it) => ({
      "@type": "Question",
      name: it.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: it.answer,
      },
    })),
    ...(opts?.contributor ? { contributor: EDITORIAL_CONTRIBUTOR } : {}),
  };
}

/**
 * 商品コレクション ItemList スキーマ。/goods, /equipment-finder で使う。
 */
export function productCollectionSchema(input: {
  name: string;
  url: string;
  products: { name: string; url: string; description?: string; brand?: string; image?: string }[];
}): Schema {
  const { name, url, products } = input;
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    url,
    itemListElement: products.slice(0, 20).map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Product",
        name: p.name,
        url: p.url,
        ...(p.image ? { image: p.image } : {}),
        ...(p.description ? { description: p.description } : {}),
        ...(p.brand ? { brand: { "@type": "Brand", name: p.brand } } : {}),
      },
    })),
  };
}

export function courseListSchema(
  courses: { name: string; description: string }[]
): Schema {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: courses.slice(0, 10).map((course, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Course",
        name: course.name,
        description: course.description,
        provider: ORG_REF,
      },
    })),
  };
}

export function datasetSchema(input: {
  name: string;
  description: string;
  url: string;
  keywords?: string[];
  temporalCoverage?: string;
  license?: string;
  variableMeasured?: string[];
  isBasedOn?: { name: string; url: string }[];
}): Schema {
  const { name, description, url, keywords, temporalCoverage, license, variableMeasured, isBasedOn } = input;
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name,
    description,
    url,
    creator: ORG_REF,
    inLanguage: "ja",
    ...(license ? { license } : {}),
    ...(keywords ? { keywords } : {}),
    ...(temporalCoverage ? { temporalCoverage } : {}),
    ...(variableMeasured ? { variableMeasured } : {}),
    ...(isBasedOn
      ? {
          isBasedOn: isBasedOn.map((d) => ({
            "@type": "Dataset",
            name: d.name,
            url: d.url,
          })),
        }
      : {}),
  };
}

export function qaPageSchema(input: {
  name: string;
  description: string;
  url: string;
}): Schema {
  return {
    "@context": "https://schema.org",
    "@type": "QAPage",
    name: input.name,
    description: input.description,
    url: input.url,
    inLanguage: "ja",
    isPartOf: WEBSITE_REF,
    publisher: ORG_REF,
  };
}

export function definedTermSetSchema(input: {
  name: string;
  url: string;
  description?: string;
  terms: { name: string; description: string }[];
}): Schema {
  return {
    "@context": "https://schema.org",
    "@type": "DefinedTermSet",
    name: input.name,
    url: input.url,
    inLanguage: "ja",
    ...(input.description ? { description: input.description } : {}),
    hasDefinedTerm: input.terms.slice(0, 50).map((t) => ({
      "@type": "DefinedTerm",
      name: t.name,
      description: t.description,
      inDefinedTermSet: input.url,
    })),
  };
}

export function quizSchema(input: {
  name: string;
  description: string;
  url: string;
  about?: string;
  questions: {
    text: string;
    choices: string[];
    correct: number;
    explanation?: string;
  }[];
}): Schema {
  return {
    "@context": "https://schema.org",
    "@type": "Quiz",
    name: input.name,
    description: input.description,
    url: input.url,
    inLanguage: "ja",
    ...(input.about ? { about: { "@type": "Thing", name: input.about } } : {}),
    educationalUse: "practice",
    provider: ORG_REF,
    hasPart: input.questions.slice(0, 10).map((q) => ({
      "@type": "Question",
      name: q.text,
      suggestedAnswer: q.choices.map((c) => ({
        "@type": "Answer",
        text: c,
      })),
      acceptedAnswer: {
        "@type": "Answer",
        text: q.choices[q.correct],
        ...(q.explanation ? { comment: { "@type": "Comment", text: q.explanation } } : {}),
      },
    })),
  };
}

export function dataCatalogSchema(input: {
  name: string;
  description: string;
  url: string;
  datasets: { name: string; url: string; description?: string }[];
}): Schema {
  return {
    "@context": "https://schema.org",
    "@type": "DataCatalog",
    name: input.name,
    description: input.description,
    url: input.url,
    inLanguage: "ja",
    creator: ORG_REF,
    dataset: input.datasets.map((d) => ({
      "@type": "Dataset",
      name: d.name,
      url: d.url,
      ...(d.description ? { description: d.description } : {}),
    })),
  };
}

/**
 * WebApplication schema for a tool/feature page. Used by the 3 Copilot
 * flagship features to:
 *  - declare they are a free, web-based application
 *  - link to each other via `mentions` so search engines see the journey
 * Free-text actions are intentionally omitted because questions and search
 * terms must never be serialized into a URL.
 */
export function webApplicationSchema(input: {
  name: string;
  description: string;
  url: string;
  applicationCategory?: string;
  /** Cross-feature mentions — peer Copilot features */
  mentions?: { name: string; url: string }[];
  /** Deprecated compatibility input. It is never emitted into JSON-LD. */
  searchUrlTemplate?: string;
  featureList?: string[];
}): Schema {
  const schema: Schema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: input.name,
    description: input.description,
    url: input.url,
    inLanguage: "ja",
    applicationCategory: input.applicationCategory ?? "BusinessApplication",
    operatingSystem: "Any (Web Browser)",
    ...(PUBLIC_COMMERCE_PAUSED ? {} : {
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "JPY" },
    }),
    provider: PUBLISHER_REF,
  };
  if (input.mentions && input.mentions.length > 0) {
    schema.mentions = input.mentions.map((m) => ({
      "@type": "WebApplication",
      name: m.name,
      url: m.url,
    }));
  }
  if (input.featureList && input.featureList.length > 0) {
    schema.featureList = input.featureList;
  }
  return schema;
}

/**
 * Single canonical reference object that links the 3 flagship features.
 * Used by webApplicationSchema callers to populate `mentions`.
 */
export const COPILOT_FEATURE_PEERS = {
  chatbot: { name: "安衛法AIチャットボット", url: `${SITE_URL}/chatbot` },
  accidentsReports: {
    name: "業種別 労働災害分析レポート",
    url: `${SITE_URL}/accidents-reports`,
  },
  planGenerator: {
    name: "年次安全衛生計画ジェネレーター",
    url: `${SITE_URL}/strategy/plan-generator`,
  },
} as const;

