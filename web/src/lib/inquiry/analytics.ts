import { hasOptionalTrackingConsent, hasPrivacySignalOptOut } from "@/lib/analytics-privacy";
import { isInquiryCategory, type InquiryCategory } from "./topics";

const STORAGE_KEY = "safe-ai:inquiry-events:v1";
const MAX_AGE = 30 * 60 * 1_000;

export const inquiryCtaPositions = ["hero", "topic", "final"] as const;
type InquiryEvent = {
  event: "inquiry_cta_click" | "inquiry_submit_click" | "generate_lead";
  service: InquiryCategory;
  position?: (typeof inquiryCtaPositions)[number];
};
type PendingInquiryEvent = InquiryEvent & { expires: number };

export function inquiryCtaEvent(category: string | undefined, position: string | undefined): InquiryEvent | null {
  if (!isInquiryCategory(category)) return null;
  const knownPosition = inquiryCtaPositions.find((value) => value === position);
  return knownPosition ? { event: "inquiry_cta_click", service: category, position: knownPosition } : null;
}

function readPending(): PendingInquiryEvent[] {
  const stored: unknown = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "[]");
  if (!Array.isArray(stored)) return [];
  return stored.flatMap((entry): PendingInquiryEvent[] => {
    if (!entry || !isInquiryCategory(entry.service) || typeof entry.expires !== "number" ||
        entry.expires <= Date.now() || entry.expires > Date.now() + MAX_AGE) return [];
    const { service, expires } = entry;
    if (entry.event === "inquiry_submit_click" || entry.event === "generate_lead") {
      return [{ event: entry.event, service, expires }];
    }
    if (entry.event !== "inquiry_cta_click") return [];
    const cta = inquiryCtaEvent(service, entry.position);
    return cta ? [{ ...cta, expires }] : [];
  });
}

export function queueInquiryEvent(item: InquiryEvent): void {
  if (!process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || !hasOptionalTrackingConsent() || hasPrivacySignalOptOut()) return;
  try {
    const queue = [...readPending(), { ...item, expires: Date.now() + MAX_AGE }];
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(queue.slice(-20)));
  } catch {
    // Analytics must never interrupt enquiries when storage is unavailable.
  }
}

export function takeInquiryEvents(): InquiryEvent[] {
  try {
    const queue = readPending();
    sessionStorage.removeItem(STORAGE_KEY);
    return queue;
  } catch {
    return [];
  }
}

export function discardInquiryEvents(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage can be unavailable in private browsing.
  }
}
