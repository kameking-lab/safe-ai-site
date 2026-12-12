import { JsonLd, webPageSchema, breadcrumbSchema } from "./json-ld";
import { Breadcrumb, type BreadcrumbItem } from "./breadcrumb";
import { SITE_URL } from "@/lib/seo-metadata";

// 柱C-4: サイトURLは seo-metadata.ts の単一ソース（SITE_URL）から取る。
// json-ld.tsx は #530 で集約済みだが本ファイルはドメイン文字列を直書きしたまま
// 取り残されており、SITE_URL 変更時に WebPage @id / breadcrumb URL が旧ドメインへ
// ドリフトする穴だった。エイリアスは名称のみ残し値はハードコードしない。
const SITE_BASE = SITE_URL;

type Crumb = { name: string; url: string };

/**
 * トップレベルページ向けの汎用 JSON-LD（WebPage + BreadcrumbList）+ 可視 breadcrumb。
 * - path はサイトルート相対 (例: "/pricing")
 * - breadcrumbs を省略すると Home → ページ名 の2段
 */
export function PageJsonLd({
  name,
  description,
  path,
  breadcrumbs,
  keywords,
  contributor,
  hideVisibleBreadcrumb = false,
}: {
  name: string;
  description: string;
  path: string;
  breadcrumbs?: Crumb[];
  keywords?: string[];
  /** E-E-A-T監修者をcontributorとして付与するか（法令隣接コンテンツ向け） */
  contributor?: boolean;
  /** JSON-LDは維持し、ルートなど視覚上重複するパンくずだけ省略する。 */
  hideVisibleBreadcrumb?: boolean;
}) {
  const url = path === "/" ? SITE_BASE : `${SITE_BASE}${path}`;
  const crumbs: Crumb[] = [{ name: "ホーム", url: SITE_BASE }];
  if (path !== "/") {
    let currentName = name;
    for (const crumb of breadcrumbs ?? []) {
      const target = new URL(crumb.url, SITE_BASE);
      if (target.origin !== SITE_BASE || target.pathname === "/") continue;
      const absolute = `${SITE_BASE}${target.pathname}`;
      if (absolute === url) {
        currentName = crumb.name;
      } else if (!crumbs.some((item) => item.url === absolute)) {
        crumbs.push({ name: crumb.name, url: absolute });
      }
    }
    crumbs.push({ name: currentName, url });
  }

  // Map JSON-LD crumbs to visible breadcrumb items (skip the "ホーム" root entry — it's the Home icon)
  const visibleItems: BreadcrumbItem[] = crumbs.slice(1).map((c) => ({
    name: c.name,
    href: c.url.startsWith(SITE_BASE) ? c.url.slice(SITE_BASE.length) || "/" : c.url,
  }));

  return (
    <>
      <JsonLd
        schema={[
          webPageSchema({ name, description, url, keywords, contributor }),
          ...(crumbs.length > 1 ? [breadcrumbSchema(crumbs)] : []),
        ]}
      />
      {hideVisibleBreadcrumb || !visibleItems.length ? null : (
        <div className="px-4 pt-3 sm:px-6">
          <Breadcrumb items={visibleItems} />
        </div>
      )}
    </>
  );
}
