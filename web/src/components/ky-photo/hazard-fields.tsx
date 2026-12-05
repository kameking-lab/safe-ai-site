import type { PhotoHazard } from "@/lib/ky/photo-ky";
import { parseHazard } from "@/lib/ky/photo-ky";

export function HazardFields({
  value: h,
  index,
  onChange,
}: {
  value: PhotoHazard;
  index: number;
  onChange: (h: PhotoHazard) => void;
}) {
  return (
    <fieldset className="pk-box">
      <legend>優先 {index + 1}</legend>
      {(["hazard", "measure"] as const).map((field) => (
        <div key={field}>
          <label>
            {field === "hazard" ? "危険" : "対策"}
            <input
              maxLength={30}
              value={h[field]}
              onChange={(e) => onChange({ ...h, [field]: e.target.value })}
            />
          </label>
          <h3>
            {field === "hazard"
              ? "対策前　可能性・重大性"
              : "対策後　可能性・重大性"}
          </h3>
          <div className="pk-scales">
            {(field === "hazard"
              ? (["likelihood", "severity"] as const)
              : (["residualLikelihood", "residualSeverity"] as const)
            ).map((key, i) => (
              <div
                key={key}
                role="group"
                aria-label={
                  (field === "hazard" ? "対策前" : "対策後") +
                  (i ? "の重大性" : "の可能性")
                }
              >
                <small>{i ? "重大性" : "可能性"}</small>
                <div>
                  {([1, 2, 3] as const).map((v) => (
                    <button
                      className="ui-press"
                      key={v}
                      aria-pressed={h[key] === v}
                      onClick={() => onChange({ ...h, [key]: v })}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
      <strong>
        リスク点　{h.likelihood * h.severity} →{" "}
        {h.residualLikelihood * h.residualSeverity}
      </strong>
      {!parseHazard(h) && (
        <p role="alert">文言を入力し、対策後の点を対策前以下にしてください。</p>
      )}
    </fieldset>
  );
}
