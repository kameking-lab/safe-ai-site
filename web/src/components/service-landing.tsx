import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { JsonLd, faqPageSchema } from "@/components/json-ld";
import { ServiceRegistrations } from "@/components/service-registrations";
import { inquiryHref } from "@/lib/inquiry/topics";
import { PUBLIC_BRAND } from "@/lib/public-operator";

type TextItem = { title: string; description: string };

type ServiceLandingProps = {
  category: "training" | "automation";
  title: string;
  heading: string;
  description: string;
  action: string;
  problems: string[];
  steps: TextItem[];
  prices: (TextItem & { yen: string })[];
  priceNote: string;
  questions: { question: string; answer: string }[];
  resources: { href: string; label: string }[];
  children: ReactNode;
};

const linkClass = "inline-flex min-h-11 items-center font-bold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4";
const panelClass = "rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900";

export function ServiceLanding({
  category, title, heading, description, action, problems, steps, prices, priceNote, questions, resources, children,
}: ServiceLandingProps) {
  const href = inquiryHref(category);
  return (
    <div className="mx-auto w-full max-w-6xl space-y-10 px-4 py-6 sm:px-6 sm:py-10">
      <JsonLd schema={faqPageSchema(questions)} />
      <header id="overview" data-primary-task aria-labelledby="service-title"
        className="grid items-end gap-6 rounded-3xl bg-slate-950 px-6 py-8 text-white sm:px-10 sm:py-12 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <h1 id="service-title" className="text-sm font-bold text-emerald-300">{title}</h1>
          <p className="mt-3 max-w-3xl text-3xl font-black tracking-tight sm:text-5xl">{heading}</p>
          <p className="mt-4 max-w-2xl leading-7 text-slate-200">{description}</p>
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <Link href={href} prefetch={false} data-primary-action="true"
              data-inquiry-category={category} data-inquiry-position="hero"
              className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-emerald-300 px-5 py-3 font-bold text-slate-950 hover:bg-emerald-200 focus-visible:outline-2 focus-visible:outline-offset-4">
              {action}<ArrowRight aria-hidden="true" className="size-4 shrink-0" />
            </Link>
            <a href="#pricing" className={linkClass}>料金の目安を見る</a>
          </div>
        </div>
        <p className="border-t border-slate-600 pt-4 text-sm leading-6 text-slate-200 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
          労働安全コンサルタント
          <span className="block font-bold text-white">{PUBLIC_BRAND}</span>
        </p>
      </header>
      <ServiceRegistrations className={panelClass} />

      <section aria-labelledby="service-problems" className="grid gap-3 sm:grid-cols-[1fr_2fr]">
        <h2 id="service-problems" className="text-2xl font-black">こんなお困りごとに</h2>
        <ul className="grid list-disc gap-2 pl-5 leading-7 text-slate-700 dark:text-slate-200">
          {problems.map((problem) => <li key={problem}>{problem}</li>)}
        </ul>
      </section>

      {children}

      <section aria-labelledby="service-flow">
        <h2 id="service-flow" className="text-2xl font-black">ご依頼の流れ</h2>
        <ol className="mt-4 grid gap-3 md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className={panelClass}>
              <h3 className="font-bold"><span className="mr-2 text-emerald-800 dark:text-emerald-300">{index + 1}.</span>{step.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-200">{step.description}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="pricing" aria-labelledby="service-pricing"
        className="scroll-mt-24 rounded-3xl bg-emerald-50 p-5 text-emerald-950 sm:p-7 dark:bg-emerald-950 dark:text-emerald-50">
        <h2 id="service-pricing" className="text-2xl font-black">料金の目安</h2>
        <ul className="mt-4 grid gap-3 md:grid-cols-2">
          {prices.map(({ title, description, yen }) => (
            <li key={title} className="rounded-xl border border-emerald-200 bg-white/70 p-4 dark:border-emerald-800 dark:bg-slate-950/50">
              <h3 className="font-bold">{title}</h3>
              <p className="mt-2 text-2xl font-black">{yen}<span className="ml-2 text-sm font-bold">（税込）から</span></p>
              <p className="mt-2 text-sm leading-6">{description}</p>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm leading-6">{priceNote}</p>
      </section>

      <section aria-labelledby="service-faq">
        <h2 id="service-faq" className="text-2xl font-black">よくある質問</h2>
        <div className="mt-4 grid gap-2">
          {questions.map(({ question, answer }) => (
            <details key={question} className="rounded-xl border border-slate-200 px-4 dark:border-slate-700">
              <summary className="min-h-11 cursor-pointer py-3 font-bold">{question}</summary>
              <p className="pb-4 text-sm leading-7 text-slate-700 dark:text-slate-200">{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-emerald-200 bg-white p-5 sm:p-7 dark:border-emerald-800 dark:bg-slate-900" aria-labelledby="service-contact">
        <h2 id="service-contact" className="text-xl font-black">{category === "training" ? "予定している講習をお聞かせください" : "時間がかかる作業を一つお聞かせください"}</h2>
        <p className="mt-2 text-sm leading-6">{category === "training" ? "ご希望のテーマや時期は、決まっている範囲でお知らせください。" : "使っている帳票やツール、作業の頻度が分かると、対応範囲を確認しやすくなります。"}</p>
        <Link id="consult-form" href={href} prefetch={false} data-inquiry-category={category} data-inquiry-position="final"
          className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 font-bold text-white hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-4">
          {action}<ArrowRight aria-hidden="true" className="size-4 shrink-0" />
        </Link>
      </section>

      <nav aria-label="サービス関連資料" className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-emerald-800 dark:text-emerald-300">
        {resources.map(({ href, label }) => <Link key={href} id={href === "/subsidies" ? "funding" : undefined} href={href} prefetch={false} className={linkClass}>{label}</Link>)}
      </nav>
    </div>
  );
}
