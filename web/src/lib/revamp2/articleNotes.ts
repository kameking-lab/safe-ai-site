import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { resolveLawNaviEntry, type LawNaviEntry } from "@/lib/law-navi/permalink";
import { resolveFulltextNaviEntry } from "@/lib/law-navi/fulltext-navi";
import { hasVerifiedPrimaryText } from "@/lib/law-navi/seo-gate";

const lines = z.array(z.string().trim()).catch([]).transform(items => items.filter(Boolean));
const reference = z.object({
  lawId: z.string().regex(/^[A-Za-z0-9]+$/),
  artSlug: z.string().min(1),
  note: z.string().trim().catch(""),
});
const articleNote = z.object({
  sourceUrl: z.string(),
  revisionId: z.string().regex(/^\d{8}_[0-9A-Z]{15}$/),
  checkedAt: z.iso.date(),
  points: lines,
  examples: lines,
  related: z.array(z.unknown()).catch([]),
});

// 静的生成時、同じ法令の全条でファイルの有無と読み込み結果を共有する。
const files = new Map<string, Record<string, unknown>>();

function readLawNotes(lawId: string) {
  const file = join(process.cwd(), "src/data/revamp2/article-notes", lawId + ".json");
  const cached = files.get(file);
  if (cached) return cached;

  let data: Record<string, unknown> = {};
  try {
    data = z.record(z.string(), z.unknown()).parse(JSON.parse(readFileSync(file, "utf8")));
  } catch (error) {
    // 解説は任意。破損や読み込み失敗で既存の条文ページの生成を止めない。
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      console.warn(`条文の解説を読み込めませんでした（${lawId}）`);
    }
  }
  files.set(file, data);
  return data;
}

export async function getArticleNotes({ entry, isDeleted }: { entry: LawNaviEntry; isDeleted: boolean }) {
  const { egovLawId: lawId, artSlug, article } = entry;
  if (isDeleted || article.sourceVersionKind === "historical" || !/^[A-Za-z0-9]+$/.test(lawId)) return null;
  const raw = readLawNotes(lawId)[artSlug];
  if (!raw || !hasVerifiedPrimaryText(entry)) return null;
  const parsed = articleNote.safeParse(raw);
  if (!parsed.success) return null;

  const { sourceUrl, revisionId, checkedAt, points, examples } = parsed.data;
  if (
    sourceUrl !== `https://laws.e-gov.go.jp/law/${lawId}` ||
    sourceUrl !== article.sourceUrl ||
    revisionId !== article.sourceRevisionId ||
    checkedAt > new Date().toISOString().slice(0, 10)
  ) return null;

  const related = [];
  for (const item of parsed.data.related) {
    const ref = reference.safeParse(item);
    if (!ref.success) continue;
    const { lawId, artSlug, note } = ref.data;
    const entry = resolveLawNaviEntry(lawId, artSlug) ??
      await resolveFulltextNaviEntry(lawId, artSlug);
    if (!entry || ("isDeleted" in entry && entry.isDeleted)) continue;
    related.push({
      path: entry.path,
      label: `${entry.article.law} ${entry.article.articleNum}`,
      note,
    });
  }
  if (!points.length && !examples.length && !related.length) return null;
  return { sourceUrl, revisionId, checkedAt, points, examples, related };
}
