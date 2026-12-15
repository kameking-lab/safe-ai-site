import { PUBLIC_COMMERCE_PAUSED, isCommercePausedPath } from "@/config/commerce-visibility";
import NextLink from "next/link";
import { FooterNoteGuides } from "./footer-note-guides";
import type { ComponentProps } from "react";
import { OPERATOR_INFO_PATH, PUBLIC_BRAND } from "@/lib/public-operator";
import { FooterStyles } from "./footer-styles";
import { AppStorePromo } from "./app-store/app-store-promo";

function Link(props: ComponentProps<typeof NextLink>) {
  return <NextLink {...props} prefetch={false} />;
}

const TRUST_LINKS = [
  { href: OPERATOR_INFO_PATH, label: "運営者情報" },
  { href: "/contact", label: "お問い合わせ" },
  { href: "/privacy", label: "プライバシーポリシー" },
  { href: "/about/usage-notes", label: "免責事項・ご利用上の注意" },
  { href: "/about/quality", label: "編集方針・情報品質" },
] as const;

function TrustLinks() {
  return TRUST_LINKS.map(({ href, label }) => (
    <Link key={href} href={href} className="footer-legal-link max-w-full underline">
      {label}
    </Link>
  ));
}

// 専用画面と、通常フッターを非表示にするチャット用。
export function StandaloneFooter() {
  return (
    <footer className="bg-slate-900 px-4 py-2 text-white print:hidden standalone-footer">
      <nav aria-label="運営・規約" className="mx-auto flex max-w-7xl flex-wrap gap-x-5 text-sm [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center">
        <TrustLinks />
      </nav>
    </footer>
  );
}

const OTHER_LINKS = [
  { href: "/site-map", label: "サイトマップ" },
  { href: "/terms", label: "利用規約" },
  { href: "/security-policy", label: "情報セキュリティ基本方針" },
  { href: "/safety-ai", label: "安全AIポータル" },
  { href: "/training/safety-seminars", label: "安全研修ライブラリ" },
  { href: "/training/ai-seminars", label: "AI実務研修" },
  { href: "/tools/construction-calculators", label: "建設計算ツール" },
  { href: "/materials/safety-images", label: "現場安全看板" },
  { href: "/about/data-sources", label: "データの出典" },
  { href: "/about", label: "サイトについて" },
  { href: "/about/project-story", label: "プロジェクトについて" },
  { href: "/services/training", label: "安全・AIの出張講習" },
] as const;

export function Footer() {
  return (
    <>
      <FooterStyles />
      <footer data-site-footer className="footer-shell">
        <div data-home-compact-footer className="hidden">
          {!PUBLIC_COMMERCE_PAUSED && (
            <div className="flex flex-wrap gap-x-5">
              <Link href="/services/training" className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">安全・AIの出張講習</Link>
              <Link href="/services/automation" className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">業務自動化の外注・業務委託</Link>
            </div>
          )}
          <nav aria-label="運営・規約" className="flex flex-wrap gap-x-5">
            <TrustLinks />
            <Link href="/site-map" className="footer-legal-link">サイトマップ</Link>
            <Link href="/terms" className="footer-legal-link">利用規約</Link>
            {!PUBLIC_COMMERCE_PAUSED && <Link href="/pricing/terms" className="footer-legal-link">Pro の条件</Link>}
          </nav>
        </div>
        <div className="footer-inner">
          <nav
            aria-label="運営・規約"
            className="mb-3 flex flex-wrap gap-x-5 gap-y-1"
          >
            <TrustLinks />
            {OTHER_LINKS.filter(({ href }) => !isCommercePausedPath(href)).map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="ui-press footer-legal-link min-w-[44px] max-w-full [overflow-wrap:anywhere]"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {!PUBLIC_COMMERCE_PAUSED && (
            <section
              aria-labelledby="footer-automation-title"
              className="footer-consult"
            >
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="footer-automation-title" className="text-base font-bold">業務自動化・業務委託</h2>
              </div>
              <Link
                href="/services/automation"
                data-automation-cta-position="footer"
                className="ui-press footer-consult-link"
              >
                対応業務・お見積り
                <span aria-hidden="true">↗</span>
              </Link>
            </section>
          )}

          <FooterNoteGuides />

          <AppStorePromo className="mt-3" />
          <p className="footer-copyright">© 2026 {PUBLIC_BRAND}</p>
        </div>
      </footer>
    </>
  );
}
