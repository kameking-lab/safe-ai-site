
import { NextResponse } from "next/server";
import { inquiryHref, inquiryTopicHref } from "@/lib/inquiry/topics";

function redirectToInquiry(request: Request) {
  const url = new URL(request.url);
  const path = url.searchParams.get("type") === "ppe-selection"
    ? inquiryTopicHref("ppe-selection")
    : inquiryHref("automation");
  return NextResponse.redirect(new URL(path, url), {
    status: 303,
    headers: { "Cache-Control": "no-store" },
  });
}

export const GET = redirectToInquiry;
export const POST = redirectToInquiry;
