
import { redirect } from "next/navigation";
import { inquiryHref, inquiryTopicHref, queryValue, type InquiryQuery } from "@/lib/inquiry/topics";

export default async function AutomationEmailContactPage({
  searchParams = Promise.resolve({}),
}: { searchParams?: Promise<InquiryQuery> }) {
  redirect(queryValue(await searchParams, "subject") === "ppe-selection"
    ? inquiryTopicHref("ppe-selection")
    : inquiryHref("automation"));
}
