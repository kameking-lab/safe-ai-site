import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import type { Metadata } from "next";
import { FeaturesIndexClient } from "./features-index-client";
import { withSiteOpenGraph } from "@/lib/seo-metadata";
import { getSearchablePortfolioFeatures } from "@/config/feature-portfolio";
import { FEATURE_SHORTCUTS } from "@/config/feature-shortcuts";
import { AutomationServicePromo } from "@/components/automation/automation-service-promo";
import { getAutomationConsultAvailability } from "@/lib/automation-consult/availability";
import { PageJsonLd } from "@/components/page-json-ld";

const VISIBLE_FEATURE_COUNT = getSearchablePortfolioFeatures().length + FEATURE_SHORTCUTS.length;
const FEATURES_DESCRIPTION = `朝礼の準備、法令の確認、安全教育などに使える${VISIBLE_FEATURE_COUNT}件の機能${PUBLIC_COMMERCE_PAUSED ? "" : "と自動化の例"}を、目的やキーワードで探せます。`;

export const metadata: Metadata = {
  alternates: { canonical: "/features" },
  title: "全機能｜朝礼・法令確認・安全教育のツールを探す",
  description: FEATURES_DESCRIPTION,
  openGraph: withSiteOpenGraph("/features", {
    title: "全機能｜朝礼・法令確認・安全教育のツールを探す",
    description: FEATURES_DESCRIPTION,
  }),
};

export default function FeaturesPage() {
  return (
    <>
      <PageJsonLd
        name="全機能"
        description={FEATURES_DESCRIPTION}
        path="/features"
      />
      <FeaturesIndexClient />
      <AutomationServicePromo
        position="features"
        availability={getAutomationConsultAvailability()}
        title="現場の安全業務に合わせた自動化・講習・資料作成も相談できます"
        cta="業務自動化について相談する"
      />
    </>
  );
}
