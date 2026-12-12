import { expect, it } from "vitest";
import { arithmeticChecks } from "./arithmetic-checks";
import { CONSTRUCTION_CALCULATORS, getCalculator } from "./registry";
import { normalizeValues } from "./schema";

it.each(CONSTRUCTION_CALCULATORS)("$slug の公開検算例を入力制約と照合する", (calc) => {
  const check = arithmeticChecks[calc.slug];
  const { values, errors } = normalizeValues(calc, check.input);
  expect(errors).toEqual([]);
  const outcome = calc.compute(values);
  expect(outcome).toMatchObject({ value: check.answer, unit: check.unit });
  expect(check.example).toContain(check.answer);
  if (check.input.dumpCapacity || check.input.truckCapacity) {
    expect(outcome.summary).toContain("22台");
  }
});

it.each([
  ["concrete-volume", 100.01],
  ["soil-volume-conversion", 90.1],
] as const)("%s で積載量をわずかに超えたら切り上げる", (slug, volume) => {
  const calc = getCalculator(slug)!;
  const { values, errors } = normalizeValues(calc, { ...arithmeticChecks[slug].input, volume });
  expect(errors).toEqual([]);
  expect(calc.compute(values).summary).toContain("23台");
});
