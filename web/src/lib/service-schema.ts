import { ORG_ID } from "@/components/json-ld";
import { inquiryHref } from "@/lib/inquiry/topics";
import { SITE_URL } from "@/lib/seo-metadata";

export function serviceSchema({
  path, title, description, serviceType, category,
}: {
  path: string;
  title: string;
  description: string;
  serviceType: string[];
  category: "training" | "automation";
}) {
  const url = SITE_URL + path;
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": url + "#service",
    name: title,
    description,
    url,
    serviceType,
    provider: { "@id": ORG_ID },
    availableChannel: {
      "@type": "ServiceChannel",
      serviceUrl: SITE_URL + inquiryHref(category),
      availableLanguage: "ja",
    },
  };
}
