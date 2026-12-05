"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import type { TutorialChapter } from "./tutorial-data";

const roundButton =
  "ui-press grid size-12 shrink-0 place-items-center rounded-full border border-emerald-800/25 bg-white text-emerald-900 disabled:opacity-30 dark:bg-slate-900 dark:text-emerald-100";

/** 1機能ぶんの手順。横に送る。JavaScriptが無くても指で送れて全手順が読める。 */
export function TutorialDeck({ chapter }: { chapter: TutorialChapter }) {
  const track = useRef<HTMLOListElement>(null);
  const [current, setCurrent] = useState(0);
  const last = chapter.steps.length - 1;

  const go = (index: number) => {
    const el = track.current;
    if (!el) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: el.clientWidth * index, behavior: reduced ? "auto" : "smooth" });
  };

  return (
    <div>
      <ol
        ref={track}
        tabIndex={0}
        aria-label={`${chapter.name}の手順`}
        onScroll={(event) => {
          const el = event.currentTarget;
          setCurrent(Math.min(last, Math.max(0, Math.round(el.scrollLeft / Math.max(1, el.clientWidth)))));
        }}
        className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-2xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {chapter.steps.map((step, index) => (
          <li key={step.image} className="w-full shrink-0 snap-center snap-always px-1">
            <h3 className="flex items-center gap-2 text-lg font-black">
              <span
                className={`grid size-8 shrink-0 place-items-center rounded-full bg-amber-400 text-base text-slate-950 ${index === current ? "ui-pop" : ""}`}
              >
                {index + 1}
              </span>
              {step.title}
            </h3>
            <div className="mt-3 grid h-[21rem] place-items-center rounded-2xl bg-[#eef3ee] p-3 dark:bg-slate-800">
              <div
                className="relative overflow-hidden rounded-xl bg-white shadow-lg"
                style={{ width: `min(100%, ${((19.5 * step.width) / step.height).toFixed(2)}rem, 34rem)` }}
              >
                <Image
                  src={`/tutorial/${step.image}.webp`}
                  alt={step.alt}
                  width={step.width}
                  height={step.height}
                  unoptimized
                  className="block h-auto w-full"
                />
                {step.boxes?.map(([left, top, width, height]) => (
                  <span
                    key={`${left}-${top}`}
                    aria-hidden="true"
                    className={`absolute rounded-lg border-[3px] border-amber-400 shadow-[0_0_0_2px_rgb(255_255_255/0.85)] ${index === current ? "ui-pop" : ""}`}
                    style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` }}
                  />
                ))}
              </div>
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-3 flex items-center gap-2">
        <button type="button" className={roundButton} onClick={() => go(current - 1)} disabled={current === 0} aria-label="前の手順">
          <ChevronLeft aria-hidden="true" />
        </button>
        <div className="flex flex-1 justify-center gap-1.5" role="status" aria-label={`${current + 1} / ${last + 1}`}>
          {chapter.steps.map((step, index) => (
            <span
              key={step.image}
              className={`h-2 rounded-full motion-safe:transition-[width] ${index === current ? "w-6 bg-emerald-700" : "w-2 bg-emerald-900/20 dark:bg-white/25"}`}
            />
          ))}
        </div>
        {current < last ? (
          <button type="button" className={roundButton} onClick={() => go(current + 1)} aria-label="次の手順">
            <ChevronRight aria-hidden="true" />
          </button>
        ) : (
          <span className="size-12 shrink-0" aria-hidden="true" />
        )}
      </div>
      <Link
        href={chapter.href}
        prefetch={false}
        className="ui-press mt-3 flex min-h-12 items-center justify-center gap-2 rounded-full bg-emerald-800 px-5 text-base font-bold text-white hover:bg-emerald-900"
      >
        {chapter.name}を使う
        <ArrowRight size={18} aria-hidden="true" />
      </Link>
    </div>
  );
}
