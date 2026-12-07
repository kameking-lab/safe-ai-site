
import { inquiryHref } from "@/lib/inquiry/topics";
import { SITE_URL } from "@/lib/seo-metadata";

export const AUTOMATION_PAGE_PATH = "/services/automation";
export const AUTOMATION_PAGE_TITLE = "業務自動化の外注・業務委託";
export const AUTOMATION_PAGE_DESCRIPTION =
  "Excel集計、帳票作成、定型通知などの業務自動化を、現状の確認から開発・引き継ぎまで承ります。対応範囲を確認し、個別にお見積りします。";
export const AUTOMATION_PAGE_URL = SITE_URL + AUTOMATION_PAGE_PATH;

export function buildAutomationServiceSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": AUTOMATION_PAGE_URL + "#service",
    name: AUTOMATION_PAGE_TITLE,
    description: AUTOMATION_PAGE_DESCRIPTION,
    url: AUTOMATION_PAGE_URL,
    serviceType: ["業務自動化支援", "AI導入支援", "マニュアル・手順書作成"],
    provider: {
      "@type": "Organization",
      "@id": SITE_URL + "/#organization",
      name: "安全AIポータル",
      url: SITE_URL,
    },
    areaServed: { "@type": "Country", name: "日本" },
    availableChannel: {
      "@type": "ServiceChannel",
      serviceUrl: SITE_URL + inquiryHref("automation"),
      availableLanguage: "ja",
    },
  };
}
