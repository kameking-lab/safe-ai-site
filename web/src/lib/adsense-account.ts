import { isPreviewSafetyMode } from "@/lib/server/deployment-safety";

export const ADSENSE_ACCOUNT_META = "ca-pub-8751260838396451";

// The script must use the same account as ads.txt and metadata.
export function configuredAdsensePublisherId(value: string | undefined): string | null {
  return value === ADSENSE_ACCOUNT_META ? ADSENSE_ACCOUNT_META : null;
}

export function productionAdsensePublisherId(): string | null {
  if (process.env.NODE_ENV !== "production" ||
      process.env.VERCEL_ENV !== "production" || isPreviewSafetyMode()) return null;
  return configuredAdsensePublisherId(process.env.NEXT_PUBLIC_ADSENSE_PUB_ID);
}

export function adsenseAccountMetadata() {
  return {
    "google-adsense-account": ADSENSE_ACCOUNT_META,
  } as const;
}
