
import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { JsonLd, breadcrumbSchema, organizationSchema, webPageSchema } from "@/components/json-ld";
import { ogImageUrl } from "@/lib/og-url";
import { SITE_URL, withSiteOpenGraph, withSiteTwitter } from "@/lib/seo-metadata";
import { parseAutomationConsultationTypePrefill } from "@/lib/automation-consult/prefill";
import { legacyAutomationHref, type InquiryQuery } from "@/lib/inquiry/topics";
import AutomationServiceContent from "./AutomationServiceContent";
import {
  AUTOMATION_PAGE_DESCRIPTION as description,
  AUTOMATION_PAGE_PATH as path,
  AUTOMATION_PAGE_TITLE as title,
  AUTOMATION_PAGE_URL as url,
  buildAutomationServiceSchema,
} from "./automation-service-schema";

export async function generateMetadata({ searchParams }: { searchParams: Promise<InquiryQuery> }): Promise<Metadata> {
  if (PUBLIC_COMMERCE_PAUSED) return {};
  const query = await searchParams;
  const image = ogImageUrl(title, "対応範囲を確認してお見積り");
  return {
    title, description,
    alternates: { canonical: path },
    openGraph: withSiteOpenGraph(path, {
      title, description, type: "website",
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    }),
    twitter: withSiteTwitter({ title, description, images: [image] }),
    robots: { index: Object.keys(query).length === 0, follow: true },
  };
}

export default async function AutomationServicePage({ searchParams }: { searchParams: Promise<InquiryQuery> }) {
  const query = await searchParams;
  if (PUBLIC_COMMERCE_PAUSED) return null;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    for (const item of [value].flat()) if (item !== undefined) params.append(key, item);
  }
  const legacyType = parseAutomationConsultationTypePrefill(params);
  if (legacyType) redirect(legacyAutomationHref(legacyType));

  return (
    <>
      <JsonLd schema={[
        webPageSchema({ name: title, description, url, datePublished: "2026-07-23", dateModified: "2026-12-07" }),
        breadcrumbSchema([{ name: "ホーム", url: SITE_URL }, { name: title, url }]),
        organizationSchema(),
        buildAutomationServiceSchema(),
      ]} />
      <AutomationServiceContent />
    </>
  );
}
