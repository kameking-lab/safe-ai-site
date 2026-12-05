const RADIUS = 15.9155; // 円周がちょうど100になる半径

/** 円の進み具合。終わったらチェックに変わる（動きは app/ui-motion.css）。 */
export function ProgressRing({
  value,
  max,
  label,
  size = 44,
}: {
  value: number;
  max: number;
  /** 読み上げ用の名前。例「入力」 */
  label: string;
  size?: number;
}) {
  const safeMax = Math.max(1, max);
  const current = Math.min(Math.max(0, value), safeMax);
  const done = current === safeMax;
  return (
    <span
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={current}
      className="relative inline-grid shrink-0 place-items-center"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 36 36" width={size} height={size} aria-hidden="true" className="-rotate-90">
        <circle cx="18" cy="18" r={RADIUS} fill="none" strokeWidth="3.5" className="stroke-slate-200 dark:stroke-slate-700" />
        <circle
          cx="18"
          cy="18"
          r={RADIUS}
          fill="none"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray="100"
          strokeDashoffset={100 - (current / safeMax) * 100}
          className={`ui-ring stroke-emerald-700 dark:stroke-emerald-400 ${current === 0 ? "opacity-0" : ""}`}
        />
      </svg>
      <span className="absolute text-xs font-bold tabular-nums text-slate-800 dark:text-slate-100" aria-hidden="true">
        {done ? (
          <svg
            className="ui-check text-emerald-700 dark:text-emerald-400"
            viewBox="0 0 24 24"
            width={size * 0.5}
            height={size * 0.5}
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        ) : (
          `${current}/${safeMax}`
        )}
      </span>
    </span>
  );
}
