"use client";

import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { KyHandoffLink } from "@/components/ky-handoff-link";
import { proStartHref } from "@/lib/pro-start";

type Analysis = { cause: string; measures: [string, string, string] };
type State =
  | { kind: "loading" }
  | { kind: "locked"; signedIn: boolean; askedPro: boolean }
  | { kind: "empty"; canGenerate: boolean }
  | { kind: "working" }
  | { kind: "ready"; analysis: Analysis }
  | { kind: "error"; message: string };

const button =
  "ui-press inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-emerald-800 px-5 text-base font-bold text-white hover:bg-emerald-900 disabled:opacity-50";

/** 事例の原因と対策3つ（Pro）。答えは事例ごとに保存され、同じ事例なら同じ答えを見せる。 */
export function AiCausePanel({ caseId, accidentType }: { caseId: string; accidentType: string }) {
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    let alive = true;
    fetch(`/api/fatal-accidents/ai-cause?id=${encodeURIComponent(caseId)}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((body) => {
        if (!alive) return;
        if (body?.state === "ready") setState({ kind: "ready", analysis: body.analysis });
        else if (body?.state === "locked") setState({ kind: "locked", signedIn: !!body.signedIn, askedPro: false });
        else if (body?.state === "empty") setState({ kind: "empty", canGenerate: !!body.canGenerate });
        else setState({ kind: "empty", canGenerate: false });
      })
      .catch(() => alive && setState({ kind: "empty", canGenerate: false }));
    return () => {
      alive = false;
    };
  }, [caseId]);

  const generate = async () => {
    setState({ kind: "working" });
    const response = await fetch("/api/fatal-accidents/ai-cause", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: caseId }),
    }).catch(() => null);
    const body = await response?.json().catch(() => null);
    if (body?.state === "ready") setState({ kind: "ready", analysis: body.analysis });
    else setState({ kind: "error", message: body?.error?.message ?? "いまは使えません。時間をおいてお試しください。" });
  };

  if (PUBLIC_COMMERCE_PAUSED && state.kind === "locked") return null;
  if (state.kind === "loading" || (state.kind === "empty" && !state.canGenerate)) return null;

  return (
    <section aria-labelledby="ai-cause-heading" className="mt-6 rounded-2xl border border-emerald-900/15 bg-white p-4 dark:bg-slate-900" data-ai-cause-panel={state.kind}>
      <h2 id="ai-cause-heading" className="flex items-center gap-2 text-lg font-black">
        <Sparkles className="h-5 w-5 text-amber-500" aria-hidden="true" />
        AIで原因と対策を考える
      </h2>

      {state.kind === "locked" &&
        (state.askedPro ? (
          <p className="mt-3 text-sm font-bold">
            Proで使えます。
            <Link href={proStartHref(`/fatal-accidents/${caseId}`)} prefetch={false} className="ml-2 text-emerald-800 underline underline-offset-4 dark:text-emerald-300">
              {state.signedIn ? "Proを見る" : "ログインしてProを見る"}
            </Link>
          </p>
        ) : (
          <button type="button" className={`${button} mt-3`} onClick={() => setState({ ...state, askedPro: true })}>
            原因と対策3つを出す
          </button>
        ))}

      {state.kind === "empty" && (
        <>
          <button type="button" className={`${button} mt-3`} onClick={generate}>
            原因と対策3つを出す
          </button>
          <p className="mt-1 text-xs">
            公表事例をGoogle Geminiで分析し、結果を事例ごとに保存します。 <Link href="/privacy" className="underline">プライバシーポリシー</Link>
          </p>
        </>
      )}

      {state.kind === "working" && (
        <p className="mt-3 text-sm font-bold" role="status">
          考えています…
        </p>
      )}

      {state.kind === "error" && (
        <p className="mt-3 text-sm font-bold text-red-700 dark:text-red-300" role="alert">
          {state.message}
        </p>
      )}

      {state.kind === "ready" && (
        <div className="mt-3">
          <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300">原因</p>
          <p className="mt-1 text-base font-bold leading-7">{state.analysis.cause}</p>
          <p className="mt-4 text-sm font-bold text-emerald-800 dark:text-emerald-300">対策</p>
          <ol className="mt-1 grid gap-2">
            {state.analysis.measures.map((measure, index) => (
              <li key={measure} className="flex gap-2 text-base leading-7">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-amber-400 text-sm font-black text-slate-950">{index + 1}</span>
                {measure}
              </li>
            ))}
          </ol>
          <KyHandoffLink
            className={`${button} mt-4 w-full`}
            handoff={{
              source: "accident",
              accidentId: caseId,
              accidentType: "unknown",
              workDraft: `${accidentType}の事例から`,
              hazardDrafts: [{ id: "ai-cause", title: `${accidentType}：${state.analysis.cause}` }],
              measureDrafts: state.analysis.measures.map((text, index) => ({
                id: `ai-cause-${index + 1}`,
                text,
                level: (["engineering", "administrative", "ppe"] as const)[index]!,
                hazardId: "ai-cause",
              })),
            }}
          >
            この対策でKY用紙を作る
          </KyHandoffLink>
        </div>
      )}
    </section>
  );
}
