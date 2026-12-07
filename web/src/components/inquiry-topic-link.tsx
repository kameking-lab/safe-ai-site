
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { inquiryHref, inquiryTopicHref, inquiryTopics, type InquiryTopic } from "@/lib/inquiry/topics";
import type { HazardTypeSlug } from "@/lib/accidents/type-normalization";

export function InquiryTopicLink(props: { topic: InquiryTopic } | { hazard: HazardTypeSlug }) {
  const href = "hazard" in props ? inquiryHref("training", `hazard-${props.hazard}`) : inquiryTopicHref(props.topic);
  return (
    <Link href={href} prefetch={false} data-inquiry-category={"hazard" in props ? "training" : inquiryTopics[props.topic][0]} data-inquiry-position="topic"
      className="inline-flex min-h-11 items-center gap-2 py-2 text-sm font-bold text-emerald-800 underline underline-offset-4 dark:text-emerald-300">
      このテーマで相談 <ArrowRight aria-hidden="true" className="size-4" />
    </Link>
  );
}
