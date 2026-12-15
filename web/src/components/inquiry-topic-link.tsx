
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { isPublicInquiryCategory, inquiryHref, inquiryTopicHref, inquiryTopics, type InquiryTopic } from "@/lib/inquiry/topics";
import type { HazardTypeSlug } from "@/lib/accidents/type-normalization";

export function InquiryTopicLink(props: ({ topic: InquiryTopic } | { hazard: HazardTypeSlug }) & { onDarkBackground?: boolean }) {
  const category = "hazard" in props ? "training" : inquiryTopics[props.topic][0];
  if (!isPublicInquiryCategory(category)) return null;
  const href = "hazard" in props ? inquiryHref("training", `hazard-${props.hazard}`) : inquiryTopicHref(props.topic);
  const color = props.onDarkBackground ? "text-emerald-200" : "text-emerald-800 dark:text-emerald-300";
  return (
    <Link href={href} prefetch={false} data-inquiry-category={category} data-inquiry-position="topic"
      className={`inline-flex min-h-11 items-center gap-2 py-2 text-sm font-bold underline underline-offset-4 ${color}`}>
      このテーマで相談 <ArrowRight aria-hidden="true" className="size-4" />
    </Link>
  );
}
