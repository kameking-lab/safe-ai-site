import { filterSeriousCasesPage } from "@/lib/accident-news/serious-cases";
import { accidentTypeNames } from "@/lib/ky/photo-ky";

const word = /^[一-龥々ぁ-ゖァ-ヴー]{2,8}$/u;
const reply = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: {
      "Cache-Control":
        status === 200 ? "public, max-age=3600, s-maxage=86400" : "no-store",
    },
  });

/** 事故の型と作業の語から、場面の合う公開済みの死亡例を1件だけ返す（AIは使わない）。合わなければ返さない。 */
export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const type = params.get("type") ?? "";
  const words = (params.get("kw") ?? "")
    .split(",")
    .filter((w) => word.test(w))
    .slice(0, 3);
  if (!accidentTypeNames.has(type))
    return reply({ error: { code: "INVALID_REQUEST" } }, 400);
  const cases = filterSeriousCasesPage({
    type,
    limit: 5000,
    order: "newest",
  }).cases.filter((c) => c.detailPath);
  let best: (typeof cases)[number] | undefined,
    bestScore = -1;
  for (const c of cases) {
    const s = words.filter((w) => c.description.includes(w)).length;
    if (s > bestScore) {
      best = c;
      bestScore = s;
    }
  }
  // 作業の語が1つも合わない例は出さない（型だけ同じで場面の違う例は、かえって紛らわしい）。
  if (!best || bestScore < 1) return reply({ case: null });
  const text = best.description.replace(/\s+/gu, " ").trim();
  return reply({
    case: {
      id: best.id,
      title:
        best.year + "年　" + text.slice(0, 40) + (text.length > 40 ? "…" : ""),
    },
  });
}
