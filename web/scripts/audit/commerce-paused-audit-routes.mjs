// 販売・受託の案内を止めている間（web/src/config/commerce-visibility.ts の
// PUBLIC_COMMERCE_PAUSED が true）は、トップへ一時転送するページを計測できない。
// その間だけ計測対象と予算の照合から外す。false に戻すと従来どおり計測する。
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// 他の監査スクリプトと同じく web/ を作業ディレクトリとして読む。
const source = readFileSync(
  resolve(process.cwd(), "src/config/commerce-visibility.ts"),
  "utf8",
);

export const COMMERCE_PAUSED =
  /export const PUBLIC_COMMERCE_PAUSED\s*=\s*true\b/u.test(source);

const pausedPaths = [
  ...(source.match(/COMMERCE_PATHS\s*=\s*\[([\s\S]*?)\]/u)?.[1] ?? "").matchAll(
    /"([^"]+)"/gu,
  ),
].map((match) => match[1]);

export function isPausedAuditPath(path) {
  return (
    COMMERCE_PAUSED &&
    pausedPaths.some((base) => path === base || path.startsWith(`${base}/`))
  );
}

// 予算表（config/performance-budgets.json）のページIDと計測パスの対応。
const AUDIT_ROUTE_PATHS = { automation: "/services/automation" };

export const PAUSED_AUDIT_ROUTE_IDS = Object.entries(AUDIT_ROUTE_PATHS)
  .filter(([, path]) => isPausedAuditPath(path))
  .map(([id]) => id);

export function withoutPausedAuditRoutes(budget) {
  if (PAUSED_AUDIT_ROUTE_IDS.length === 0) return budget;
  const routes = { ...budget.routes };
  for (const id of PAUSED_AUDIT_ROUTE_IDS) delete routes[id];
  const layoutCohorts = Object.fromEntries(
    Object.entries(budget.layoutCohorts ?? {}).map(([cohort, members]) => [
      cohort,
      members.filter((id) => !PAUSED_AUDIT_ROUTE_IDS.includes(id)),
    ]),
  );
  return { ...budget, routes, layoutCohorts };
}
