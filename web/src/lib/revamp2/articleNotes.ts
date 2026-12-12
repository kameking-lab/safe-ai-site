import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { resolveLawNaviEntry } from "@/lib/law-navi/permalink";
import { resolveFulltextNaviEntry } from "@/lib/law-navi/fulltext-navi";

const lines = z.array(z.string().trim()).catch([]).transform(items => items.filter(Boolean));
const reference = z.object({
  lawId: z.string().regex(/^[A-Za-z0-9]+$/),
  artSlug: z.string().min(1),
  note: z.string().trim().catch(""),
});
const articleNote = z.object({
  points: lines,
  examples: lines,
  related: z.array(z.unknown()).catch([]),
});

// 静的生成時、同じ法令の全条でファイルの有無と読み込み結果を共有する。
const files = new Map<string, Record<string, unknown>>();

function readLawNotes(lawId: string) {
  const cached = files.get(lawId);
  if (cached) return cached;

  const file = join(process.cwd(), "src/data/revamp2/article-notes", lawId + ".json");
  let data: Record<string, unknown> = {};
  try {
    data = z.record(z.string(), z.unknown()).parse(JSON.parse(readFileSync(file, "utf8")));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  files.set(lawId, data);
  return data;
}

export async function getArticleNotes(lawId: string, artSlug: string) {
  if (!/^[A-Za-z0-9]+$/.test(lawId)) return null;
  const raw = readLawNotes(lawId)[artSlug];
  if (!raw) return null;
  const parsed = articleNote.safeParse(raw);
  if (!parsed.success) return null;

  const { points, examples } = parsed.data;
  const related = [];
  for (const item of parsed.data.related) {
    const ref = reference.safeParse(item);
    if (!ref.success) continue;
    const { lawId, artSlug, note } = ref.data;
    const entry = resolveLawNaviEntry(lawId, artSlug) ??
      await resolveFulltextNaviEntry(lawId, artSlug);
    if (!entry) continue;
    related.push({
      path: entry.path,
      label: `${entry.article.law} ${entry.article.articleNum}`,
      note,
    });
  }
  if (!points.length && !examples.length && !related.length) return null;
  return { points, examples, related };
}
