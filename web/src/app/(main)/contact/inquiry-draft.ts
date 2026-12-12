
import { inquiryFieldLimits } from "@/lib/inquiry/schema";
import { isInquiryCategory, type InquiryPrefill } from "@/lib/inquiry/topics";

export type DraftField = keyof typeof inquiryFieldLimits;
export type InquiryDraft = Record<DraftField, string> & Pick<InquiryPrefill, "category">;

const emptyFields = {
  name: "", email: "", message: "", theme: "", company: "", phone: "",
  timing: "", participants: "", region: "", format: "", budget: "",
} satisfies Record<DraftField, string>;

const MAX_AGE = 24 * 60 * 60 * 1_000;

export function freshDraft(prefill: InquiryPrefill): InquiryDraft {
  return { ...emptyFields, category: prefill.category, theme: prefill.theme };
}

export function draftStorageKey(prefill: InquiryPrefill) {
  // 「automation」は用件とテーマの両方にあるため、同名のテーマは別枠にする。
  const topic = prefill.topic && isInquiryCategory(prefill.topic) ? "topic:" + prefill.topic : prefill.topic;
  return "safeai-inquiry-draft-v1:" + (topic ?? (prefill.category || "general"));
}

export function readDraft(key: string) {
  try {
    const item = JSON.parse(localStorage.getItem(key) ?? "null");
    if (!item || typeof item.expires !== "number" || item.expires <= Date.now()) {
      localStorage.removeItem(key);
      return null;
    }
    const fields = item.fields;
    if (!fields || !isInquiryCategory(fields.category)) return null;
    const draft: InquiryDraft = { ...emptyFields, category: fields.category };
    for (const field of Object.keys(emptyFields) as DraftField[]) {
      if (typeof fields[field] === "string") {
        draft[field] = fields[field].slice(0, inquiryFieldLimits[field]);
      }
    }
    if (!["", "online", "visit", "undecided"].includes(draft.format)) draft.format = "";
    const submissionKey = typeof item.submissionKey === "string" &&
      /^[a-z0-9]{8,12}\.[A-Za-z0-9-]{16,80}$/.test(item.submissionKey) &&
      Date.now() - Number.parseInt(item.submissionKey.split(".")[0], 36) < MAX_AGE
      ? item.submissionKey : null;
    return { draft, submissionKey };
  } catch {
    return null;
  }
}

export function writeDraft(key: string, draft: InquiryDraft, submissionKey: string | null) {
  try {
    if (draft.category) {
      localStorage.setItem(key, JSON.stringify({ fields: draft, submissionKey, expires: Date.now() + MAX_AGE }));
    }
  } catch {
    // Storage can be blocked by browser settings.
  }
}

export function clearDraft(key: string, submissionKey?: string) {
  try {
    if (!submissionKey || readDraft(key)?.submissionKey === submissionKey) {
      localStorage.removeItem(key);
    }
  } catch {
    // Storage can be blocked by browser settings.
  }
}
