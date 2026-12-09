
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { inquiryHref } from "@/lib/inquiry/topics";

export function LegacyConsultAnchor() {
  const router = useRouter();
  useEffect(() => {
    const forward = () => {
      if (window.location.hash === "#consult-form") router.replace(inquiryHref("automation"));
    };
    forward();
    window.addEventListener("hashchange", forward);
    return () => window.removeEventListener("hashchange", forward);
  }, [router]);
  return null;
}
