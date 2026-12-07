import NextLink from "next/link";
import { FooterNoteGuides } from "./footer-note-guides";
import type { ComponentProps } from "react";
import { getAutomationConsultAvailability } from "@/lib/automation-consult/availability";
import { PUBLIC_OPERATOR } from "@/lib/public-operator";
import { FooterStyles } from "./footer-styles";
import { AppStorePromo } from "./app-store/app-store-promo";

function Link(props: ComponentProps<typeof NextLink>) {
  return <NextLink {...props} prefetch={false} />;
}

const TRUST_LINKS = [
  { href: "/privacy", label: "プライバシー" },
  { href: "/terms", label: "利用規約" },
  { href: "/security-policy", label: "情報セキュリティ基本方針" },
  { href: "/safety-ai", label: "安全AIポータル" },
  { href: "/training/safety-seminars", label: "安全研修ライブラリ" },
  { href: "/training/ai-seminars", label: "AI実務研修" },
  { href: "/tools/construction-calculators", label: "建設計算ツール" },
  { href: "/materials/safety-images", label: "現場安全看板" },
  { href: "/about/usage-notes", label: "ご利用上の注意" },
  { href: "/about/data-sources", label: "データの出典" },
  { href: "/about/quality", label: "情報品質" },
  { href: "/about", label: "サイトについて" },
  { href: "/about/project-story", label: "プロジェクトについて" },
  { href: "/contact", label: "お問い合わせ" },
] as const;

export function Footer() {
  const availability = getAutomationConsultAvailability();
  const consultationHref =
    availability.contactMode === "mail_client"
      ? "/contact/automation-email"
      : "/services/automation";
  return (
    <>
      <FooterStyles />
      <footer data-site-footer className="footer-shell">
        <div data-home-compact-footer className="hidden">
          <Link href={availability.webFormEnabled ? "/services/automation#consult-form" : consultationHref} className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">
            業務自動化・研修のご相談（個別見積）
          </Link>
          <nav aria-label="運営・規約" className="flex flex-wrap gap-x-5">
            <Link href="/terms" className="footer-legal-link">利用規約</Link>
            <Link href="/privacy" className="footer-legal-link">プライバシー</Link>
            <Link href="/pricing/terms" className="footer-legal-link">Pro の条件</Link>
            <Link href="/contact" className="footer-legal-link">お問い合わせ</Link>
          </nav>
        </div>
        <div className="footer-inner">
          <nav
            aria-label="運営・規約"
            className="mb-3 flex flex-wrap gap-x-5 gap-y-1"
          >
            {TRUST_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="ui-press footer-legal-link min-w-[44px] max-w-full [overflow-wrap:anywhere]"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <section
            aria-labelledby="footer-automation-title"
            className="footer-consult"
          >
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="footer-automation-title" className="text-base font-bold">自動化相談</h2>
              <span className="footer-availability">{availability.label}</span>
            </div>
            <Link
              href={consultationHref}
              data-automation-cta-position="footer"
              className="ui-press footer-consult-link"
            >
              {availability.contactMode === "mail_client"
                ? "メールで相談する"
                : "自動化例・料金を見る"}
              <span aria-hidden="true">↗</span>
            </Link>
          </section>

          <FooterNoteGuides />

          <AppStorePromo className="mt-3" />
          <p className="footer-copyright">© 2026 安全AIポータル　運営・開発：{PUBLIC_OPERATOR}</p>
        </div>
      </footer>
    </>
  );
}
