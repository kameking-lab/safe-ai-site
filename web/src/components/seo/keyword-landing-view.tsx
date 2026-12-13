import Link from "next/link";
import { ArrowRight, BookOpen, ExternalLink, ListChecks, Sparkles } from "lucide-react";
import { PageContainer, Section, Stack, Cluster } from "@/components/layout";
import { Breadcrumb } from "@/components/breadcrumb";
import type { KeywordLanding } from "@/data/seo/keyword-landing";

/**
 * Shared template for SEO-001 keyword landing pages under /guides/<slug>.
 *
 * Each guide is an *information-intent* hub for one of the four target
 * keywords identified by audit SEO-001. The page funnels readers into the
 * matching tool page (chatbot / accidents-reports / plan-generator /
 * chemical-ra) while loading the H1, H2, FAQ, HowTo content with
 * keyword-matched copy and long-tail variations.
 *
 * Markup-only — content is provided by data/seo/keyword-landing.ts.
 */
export function KeywordLandingView({ data }: { data: KeywordLanding }) {
  const isServiceFirstChatbotGuide = data.slug === "anzeneho-ai-chatbot";
  const scopeCards =
    data.audience || data.canDo || data.cannotDo || data.dataHandling ? (
      <div className="grid gap-4 sm:grid-cols-2">
        {data.audience ? (
          <section className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="text-sm font-bold text-slate-900">対象者</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-700">
              {data.audience.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </section>
        ) : null}
        {data.canDo ? (
          <section className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
            <h2 className="text-sm font-bold text-emerald-900">できること</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-700">
              {data.canDo.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </section>
        ) : null}
        {data.cannotDo ? (
          <section className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
            <h2 className="text-sm font-bold text-amber-950">できないこと・限界</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-700">
              {data.cannotDo.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </section>
        ) : null}
        {data.dataHandling ? (
          <section className="rounded-xl border border-sky-200 bg-sky-50/60 p-4">
            <h2 className="text-sm font-bold text-sky-950">データの扱い</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-700">
              {data.dataHandling.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </section>
        ) : null}
      </div>
    ) : null;
  const faqCards = (
    <Stack gap="md">
      {data.longTail.map((qa) => (
        <article
          key={qa.query}
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <h2 className="text-base font-bold leading-snug text-slate-900 sm:text-lg">
            {qa.query}
          </h2>
          <p className="mt-2 text-sm leading-7 text-slate-700">{qa.answer}</p>
        </article>
      ))}
    </Stack>
  );
  const aboutCopy = (
    <>
      <p className="text-sm leading-7 text-slate-700">
        <Link href="/about" className="font-semibold underline hover:text-emerald-700">
          安全AIポータルの運営者情報
        </Link>
        で編集方針と確認の範囲をご覧いただけます。
      </p>
      <p className="mt-2 text-sm leading-7 text-slate-700">
        訂正のご連絡は
        <Link href="/contact" className="font-semibold underline hover:text-emerald-700">
          お問い合わせフォーム
        </Link>
        の「サイトへのご意見・訂正」から、ページ名と該当箇所をお知らせください。URLは不要です。
      </p>
    </>
  );
  return (
    <PageContainer width="prose" className="py-8 md:py-10">
      <Breadcrumb
        items={[
          { name: "ガイド", href: "/guides" },
          { name: data.primaryKeyword },
        ]}
      />

      <header className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-amber-50 p-6 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
          使い方ガイド
        </p>
        <h1 className="mt-2 text-2xl font-bold leading-snug text-slate-900 sm:text-3xl">
          {data.h1}
        </h1>
        <p className="mt-3 text-sm leading-7 text-slate-700 sm:text-base">{data.lead}</p>
        <Cluster gap="sm" className="mt-5">
          <Link
            href={data.toolHref}
            className="inline-flex min-h-11 items-center gap-1 rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            {data.toolCta}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/about"
            className="inline-flex min-h-11 items-center gap-1 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            運営・確認方針
          </Link>
        </Cluster>
        <p className="mt-4 text-[11px] leading-5 text-slate-500">
          公開日 {data.datePublished}　最終更新 {data.dateModified}　・
          編集：安全AIポータル編集部
        </p>
      </header>

      {scopeCards ? (
        isServiceFirstChatbotGuide ? (
          <details className="mt-8 rounded-xl border border-slate-200 bg-white px-4">
            <summary className="flex min-h-11 cursor-pointer items-center py-3 text-sm font-semibold text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">
              対象と注意事項
            </summary>
            <div className="pb-4">{scopeCards}</div>
          </details>
        ) : (
          <Section
            title="対象者・できること・限界"
            description="入力する情報や、担当者による確認が必要な点をまとめました。"
            spacing="default"
            className="mt-8"
          >
            {scopeCards}
          </Section>
        )
      ) : null}

      <Section
        title={
          <span className="flex items-center gap-2">
            <ListChecks className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            操作の手順
          </span>
        }
        spacing="default"
        className="mt-8"
      >
        <ol className="space-y-3">
          {data.steps.map((step, i) => (
            <li
              key={step.name}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-start gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-800">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-900 sm:text-base">{step.name}</p>
                  <p className="mt-1 text-sm leading-6 text-slate-700">{step.text}</p>
                  {step.url ? (
                    <Link
                      href={step.url}
                      className="mt-2 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                    >
                      {step.url === data.toolHref ? data.toolCta : step.name}
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  ) : null}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      {isServiceFirstChatbotGuide ? (
        <details className="mt-10 rounded-xl border border-slate-200 bg-white px-4">
          <summary className="flex min-h-11 cursor-pointer items-center gap-2 py-3 text-sm font-semibold text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700">
            <BookOpen className="h-4 w-4 text-sky-700" aria-hidden="true" />
            よくある質問
          </summary>
          <div className="pb-4">{faqCards}</div>
        </details>
      ) : (
        <Section
          title={
            <span className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-sky-700" aria-hidden="true" />
              よくある質問
            </span>
          }
          spacing="default"
          className="mt-10"
        >
          {faqCards}
        </Section>
      )}

      <Section
        title={
          <span className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-600" aria-hidden="true" />
            出典・参考資料
          </span>
        }
        description="資料は新しいタブで開きます。適用条件や改正の有無は原文でご確認ください。"
        spacing="default"
        className="mt-10"
      >
        <ul className="grid gap-3 sm:grid-cols-2">
          {data.sources.map((src) => (
            <li
              key={src.url}
              className="rounded-lg border border-slate-200 bg-slate-50/60 p-3"
            >
              <a
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-slate-800 underline hover:text-emerald-700"
              >
                {src.label}
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
              {src.note ? (
                <p className="mt-1 text-xs leading-5 text-slate-600">{src.note}</p>
              ) : null}
              {src.unavailableUrl ? (
                <details className="mt-1 text-xs leading-5 text-slate-600">
                  <summary className="cursor-pointer py-2">閲覧できなかった旧URL</summary>
                  <p className="break-all">{src.unavailableUrl}</p>
                </details>
              ) : null}
            </li>
          ))}
        </ul>
      </Section>

      <Section
        title="関連ページ・関連機能"
        spacing="default"
        className="mt-10"
      >
        <ul className="grid gap-3 sm:grid-cols-2">
          {data.related.map((rel) => (
            <li key={rel.href}>
              <Link
                href={rel.href}
                className="block rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 transition hover:border-emerald-400 hover:shadow-sm"
              >
                <p className="text-sm font-bold text-slate-900">{rel.label}</p>
                <p className="mt-1 text-xs leading-5 text-slate-700">{rel.description}</p>
                <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                  ページを開く
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      {isServiceFirstChatbotGuide ? (
        <details className="mt-10 rounded-xl border border-slate-200 bg-white px-4 shadow-sm">
          <summary className="flex min-h-11 cursor-pointer items-center py-3 text-sm font-semibold text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">
            このページについて
          </summary>
          <div className="pb-4">{aboutCopy}</div>
        </details>
      ) : (
        <section className="mt-10 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-2 text-sm font-bold text-slate-900">運営と訂正の窓口</h2>
          {aboutCopy}
        </section>
      )}
    </PageContainer>
  );
}
