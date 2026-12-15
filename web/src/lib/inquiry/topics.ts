
import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import { CANONICAL_HAZARD_TYPES, type HazardTypeSlug } from "@/lib/accidents/type-normalization";

export const inquiryCategories = ["training", "automation", "ai", "feedback", "other"] as const;
export type InquiryCategory = (typeof inquiryCategories)[number];

export const inquiryLabels = {
  training: { ja: "出張講習", en: "On-site or online training" },
  automation: { ja: "自動化・業務委託", en: "Automation and outsourcing" },
  ai: { ja: "AI導入の相談", en: "AI adoption" },
  feedback: { ja: "サイトへのご意見・訂正", en: "Site feedback or corrections" },
  other: { ja: "その他", en: "Other" },
} satisfies Record<InquiryCategory, { ja: string; en: string }>;

export const inquiryTopics = {
  "safety-training": ["training", "安全教育"],
  "special-education": ["training", "特別教育の補助"],
  "ky-briefing": ["training", "KY・朝礼"],
  "heat-illness-training": ["training", "熱中症予防"],
  "ai-utilization-training": ["training", "AI活用研修"],
  "vibe-coding": ["training", "生成AI・バイブコーディング研修"],
  "training-materials": ["training", "講習・研修資料のカスタマイズ"],
  "fall-prevention": ["training", "墜落・転落災害の防止"],
  "ai-chat-work": ["training", "AIチャットの業務活用"],
  "chemicals-sds-risk-assessment": ["training", "化学物質管理・SDS・リスクアセスメント"],
  "safety-management-basics-osh-law": ["training", "安全衛生管理の基礎"],
  fullharness: ["training", "フルハーネス型墜落制止用器具の特別教育"],
  dust: ["training", "特定粉じん作業 特別教育"],
  teiatsu: ["training", "低圧電気取扱業務 特別教育"],
  "oxygen-1": ["training", "第1種酸素欠乏危険作業 特別教育"],
  "oxygen-2": ["training", "第2種酸素欠乏危険作業 特別教育"],
  automation: ["automation", "業務自動化・業務委託"],
  "csv-reporting": ["automation", "Excel・CSVの転記・集計"],
  "safety-efficiency": ["automation", "安全衛生業務の効率化"],
  manuals: ["automation", "マニュアル・手順書の整備"],
  "safety-sign-customization": ["automation", "安全看板のカスタマイズ"],
  signage: ["automation", "安全サイネージ"],
  "wbgt-weather-notifications": ["automation", "WBGT・気象通知"],
  "heat-signage": ["automation", "熱中症予防サイネージ"],
  "ky-document-automation": ["automation", "KY用紙・帳票の自動化"],
  "ai-utilization": ["ai", "業務へのAI導入"],
  "data-correction": ["feedback", "掲載内容の訂正"],
  "ppe-selection": ["other", "保護具選定"],
  "lms-waitlist": ["other", "安全教育LMS"],
  custom: ["other", "個別相談"],
  "business-plan": ["other", "法人プラン"],
  demo: ["other", "デモの相談"],
} as const satisfies Record<string, readonly [InquiryCategory, string]>;

export type InquiryTopic = keyof typeof inquiryTopics;
type HazardTopic = `hazard-${HazardTypeSlug}`;
export type InquiryQuery = Record<string, string | string[] | undefined>;
export type InquiryPrefill = { category: InquiryCategory | ""; theme: string; topic?: InquiryTopic | HazardTopic };

export function queryValue(query: InquiryQuery, key: string) {
  const value = query[key];
  return typeof value === "string" ? value : undefined;
}

export function isInquiryCategory(value: string | undefined): value is InquiryCategory {
  return inquiryCategories.some((category) => category === value);
}

export function isInquiryTopic(value: string | undefined): value is InquiryTopic {
  return Boolean(value && Object.hasOwn(inquiryTopics, value));
}

export function inquiryHref(category: InquiryCategory, topic?: InquiryTopic | HazardTopic) {
  const params = new URLSearchParams({ category });
  if (topic) params.set("theme", topic);
  return "/contact?" + params.toString();
}

export function inquiryTopicHref(topic: InquiryTopic) {
  return inquiryHref(inquiryTopics[topic][0], topic);
}

export function legacyAutomationHref(type: string | undefined) {
  if (type === "training") return inquiryTopicHref("safety-training");
  if (type === "safety-education-materials") return inquiryTopicHref("training-materials");
  return isInquiryTopic(type) ? inquiryTopicHref(type) : inquiryHref("automation");
}

export function isPublicInquiryCategory(category: InquiryCategory | ""): boolean {
  return !PUBLIC_COMMERCE_PAUSED || category === "" || category === "feedback" || category === "other";
}

export function getInquiryPrefill(query: InquiryQuery): InquiryPrefill {
  const prefill = resolveInquiryPrefill(query);
  // /feedback の既存リダイレクト先も category=demo。旧リンク・テーマ・講座IDを同様に扱う。
  if (PUBLIC_COMMERCE_PAUSED && prefill.category === "other" && prefill.topic && prefill.topic !== "ppe-selection") {
    return { category: "feedback", theme: "" };
  }
  return isPublicInquiryCategory(prefill.category) ? prefill : { category: "", theme: "" };
}

function resolveInquiryPrefill(query: InquiryQuery): InquiryPrefill {
  const requestedCategory = queryValue(query, "category");
  const requestedTheme = queryValue(query, "theme");
  if (requestedCategory === "training" && requestedTheme?.startsWith("hazard-")) {
    const hazard = CANONICAL_HAZARD_TYPES.find(({ slug }) => "hazard-" + slug === requestedTheme);
    if (hazard) return { category: "training", theme: hazard.label + "の安全教育", topic: `hazard-${hazard.slug}` };
  }
  const course = queryValue(query, "course");
  const legacyCourse = course === "necchu" ? "heat-illness-training" : course;
  const legacyCategory = isInquiryCategory(requestedCategory) ? undefined : requestedCategory;
  const topic = [requestedTheme, legacyCourse, legacyCategory].find(isInquiryTopic);
  if (topic) {
    const [category, theme] = inquiryTopics[topic];
    if (!isInquiryCategory(requestedCategory) || requestedCategory === category) {
      return { category, theme, topic };
    }
  }
  if (isInquiryCategory(requestedCategory)) return { category: requestedCategory, theme: "" };
  if (requestedCategory === "education" || queryValue(query, "topic") === "edu-pack") {
    return { category: "training", theme: inquiryTopics["training-materials"][1], topic: "training-materials" };
  }
  if (requestedCategory === "business" || queryValue(query, "tab") === "business") {
    return { category: "automation", theme: "" };
  }
  if (["question", "improvement", "data-error", "feature-request"].some((value) => value === requestedCategory)) {
    return { category: "feedback", theme: "" };
  }
  return { category: "", theme: "" };
}
