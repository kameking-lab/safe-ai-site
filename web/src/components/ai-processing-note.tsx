/** The existing send action authorizes this request; no stored opt-in is needed. */
export function AiProcessingNote({ siteSearchOnly = false }: { siteSearchOnly?: boolean }) {
  return (
    <p data-ai-processing-note="" className="my-1 text-[11px] leading-4 text-slate-600 dark:text-slate-300">
      {siteSearchOnly
        ? "回答は外部AIを使わず、サイト内の法令を検索して作成します"
        : "AI利用時、文章はGoogle Geminiで処理します"}
      （<a href="/privacy#external-services" className="underline" aria-label="プライバシーの詳細">詳細</a>）
    </p>
  );
}
