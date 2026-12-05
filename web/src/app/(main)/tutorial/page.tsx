import type { Metadata } from "next";
import Image from "next/image";
import { PageContainer } from "@/components/layout";
import { PageJsonLd } from "@/components/page-json-ld";
import { TUTORIAL } from "@/components/tutorial/tutorial-data";
import { TutorialDeck } from "@/components/tutorial/tutorial-deck";
import { ogImageUrl } from "@/lib/og-url";

const title = "使い方｜写真からKY・安衛法AI・化学物質RA・死亡事故の事例・法改正を画面で見る";
const description =
  "倉庫の中で塗料を塗る日を例に、写真からKY、安衛法AI、化学物質リスクアセスメント、死亡事故の事例、法改正・通達の使い方を実際の画面で示します。";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/tutorial" },
  openGraph: { title, description, images: [{ url: ogImageUrl("使い方｜安全AIポータル"), width: 1200, height: 630 }] },
};

export default function TutorialPage() {
  return (
    <PageContainer width="wide">
      <PageJsonLd name="使い方" description={description} path="/tutorial" />
      <h1 className="text-2xl font-black tracking-tight sm:text-4xl">使い方</h1>
      <p className="mt-1 text-sm font-bold text-emerald-800 dark:text-emerald-300">例：倉庫の中で、塗料を塗る日</p>
      <nav aria-label="使い方の章" className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-4">
        {TUTORIAL.map(({ id, title: heading, name, mascot }, index) => (
          <a
            key={id}
            href={`#${id}`}
            className={`ui-press flex min-h-16 items-center gap-1.5 rounded-2xl border border-emerald-900/15 bg-white px-1.5 py-2 dark:bg-slate-900 ${index === 0 ? "col-span-2 lg:col-span-4" : ""}`}
          >
            <Image src={mascot} alt="" width={56} height={56} className="size-10 shrink-0 object-contain" />
            <span className="min-w-0">
              <strong className="block text-[13px] leading-snug sm:text-sm">{heading}</strong>
              <span className="block text-xs">{name}</span>
            </span>
          </a>
        ))}
      </nav>
      <div className="mt-8 grid gap-12 lg:grid-cols-2 lg:gap-x-10">
        {TUTORIAL.map((chapter) => (
          <section key={chapter.id} id={chapter.id} aria-labelledby={`${chapter.id}-heading`} className="min-w-0 scroll-mt-20">
            <h2 id={`${chapter.id}-heading`} className="mb-3 flex items-center gap-3">
              <Image src={chapter.mascot} alt="" width={56} height={56} className="size-12 object-contain" />
              <span>
                <span className="block text-xl font-black leading-tight sm:text-2xl">{chapter.title}</span>
                <span className="block text-sm font-bold text-emerald-800 dark:text-emerald-300">{chapter.name}</span>
              </span>
            </h2>
            <TutorialDeck chapter={chapter} />
          </section>
        ))}
      </div>
    </PageContainer>
  );
}
