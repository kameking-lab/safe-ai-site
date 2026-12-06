import type { KyLikertScale } from "@/lib/ky/accident-similar";
import type { EditingHazard, PhotoHazard } from "@/lib/ky/photo-ky";
import { blank, pairText, parseHazard, points } from "@/lib/ky/photo-ky";

type ScoreKey =
  | "likelihood"
  | "severity"
  | "residualLikelihood"
  | "residualSeverity";
const phases: Record<
  "hazard" | "measure",
  { label: string; heading: string; keys: readonly [ScoreKey, ScoreKey] }
> = {
  hazard: { label: "危険", heading: "対策前", keys: ["likelihood", "severity"] },
  measure: {
    label: "対策",
    heading: "対策をした場合",
    keys: ["residualLikelihood", "residualSeverity"],
  },
};

/** 危険か対策を変えると、関係する点数は未記入になる。変更前の点数は薄く表示するだけ。 */
export function HazardFields({
  value: h,
  index,
  onChange,
}: {
  value: EditingHazard;
  index: number;
  onChange: (patch: Partial<PhotoHazard>) => void;
}) {
  const before = points(h.likelihood, h.severity),
    after = points(h.residualLikelihood, h.residualSeverity);
  const prev = h.prev ?? {};
  const score = (key: ScoreKey, v: KyLikertScale) => {
    const patch: Partial<PhotoHazard> = {};
    patch[key] = v;
    onChange(patch);
  };
  return (
    <fieldset className="pk-box">
      <legend>優先 {index + 1}</legend>
      {(["hazard", "measure"] as const).map((field) => {
        const phase = phases[field];
        const [l, s] = phase.keys;
        const old = pairText(prev[l] ?? null, prev[s] ?? null);
        return (
          <div key={field}>
            <label>
              {phase.label}
              <input
                maxLength={field === "measure" && (h.inputSource === "text" || h.inputSource === "weather") ? 120 : 30}
                value={h[field]}
                placeholder={h[field] ? undefined : blank}
                onChange={(e) =>
                  onChange(
                    field === "hazard"
                      ? { hazard: e.target.value }
                      : { measure: e.target.value },
                  )
                }
              />
            </label>
            {field === "measure" &&
              prev.measure &&
              prev.measure !== h.measure && (
                <button
                  type="button"
                  className="pk-prev pk-prev-text"
                  aria-label={"前の対策に戻す　" + prev.measure}
                  onClick={() => onChange({ measure: prev.measure })}
                >
                  前　{prev.measure}
                </button>
              )}
            <h3>{phase.heading}</h3>
            <div className="pk-scales">
              {phase.keys.map((key, i) => (
                <div
                  key={key}
                  role="group"
                  aria-label={phase.heading + (i ? "の重大性" : "の可能性")}
                >
                  <small>{i ? "重大性" : "可能性"}</small>
                  <div>
                    {([1, 2, 3] as const).map((v) => (
                      <button
                        className="ui-press"
                        key={v}
                        aria-pressed={h[key] === v}
                        onClick={() => score(key, v)}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            {old !== blank && old !== pairText(h[l], h[s]) && (
              <small className="pk-prev" aria-label={"変更前 " + old}>
                前　{old}
              </small>
            )}
          </div>
        );
      })}
      <strong>
        リスク点　{before ?? blank} → {after ?? blank}
      </strong>
      {!parseHazard(h) && (
        <p role="alert">
          {h.hazard.trim()
            ? "対策をした場合の点を、対策前以下にしてください。"
            : "危険を入力してください。"}
        </p>
      )}
    </fieldset>
  );
}
