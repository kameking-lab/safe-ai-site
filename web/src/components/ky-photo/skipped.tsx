import {
  skippedNote,
  skippedTitle,
  type SkippedHazard,
} from "@/lib/ky/photo-ky";

/** 今回の組に選ばなかった重大な候補。確認画面と記録に同じ言葉で出す。 */
export function SkippedSerious({ items }: { items: SkippedHazard[] }) {
  if (!items.length) return null;
  return (
    <section className="pk-skipped" aria-label={skippedTitle}>
      <h3>{skippedTitle}</h3>
      <ul>
        {items.map((h) => (
          <li key={h.hazard}>
            <strong>{h.hazard}</strong>
            <span>{h.measure}</span>
          </li>
        ))}
      </ul>
      <small>{skippedNote}</small>
    </section>
  );
}
