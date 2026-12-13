import { NextRequest, NextResponse } from "next/server";
import { summaryMockByRevisionId } from "@/data/mock/summaries";
import { getLawRevisionById } from "@/data/mock/law-revisions";
import type { SummaryApiRouteResponse } from "@/lib/types/api";
import { cdnCacheHeaders, noStoreHeaders } from "@/lib/api-cache";
import { resolveDiagnosticDelay, resolveDiagnosticError } from "@/lib/server/diagnostic-controls";
import { recordedRevisionSummary } from "@/lib/laws/recorded-revision-summary";

// F-005: 唯一のGETルート。revisionIdごとに固定応答 → Vercel Edge Cache実効。
// 法改正の追加は日次以下のペースなので1h保持+24h SWR。最大の削減効果が期待される。
const SUCCESS_CACHE = cdnCacheHeaders("DAILY");

async function wait(ms: number) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

function errorResponse(
  status: number,
  message: string,
  code: "UNAVAILABLE" | "VALIDATION" | "NETWORK" | "NOT_FOUND",
  retryable = status >= 500
) {
  return NextResponse.json<SummaryApiRouteResponse>(
    {
      ok: false,
      error: {
        code,
        message,
        retryable,
      },
    },
    { status, headers: noStoreHeaders() }
  );
}

export async function GET(request: NextRequest) {
  const revisionId = request.nextUrl.searchParams.get("revisionId");
  const delayMs = resolveDiagnosticDelay(request.nextUrl.searchParams.get("delayMs"));
  const forceError = resolveDiagnosticError(request);

  if (forceError === "timeout") {
    await wait(6000);
    return errorResponse(504, "要約API応答がタイムアウトしました。", "NETWORK");
  }

  if (delayMs > 0) await wait(delayMs);

  if (forceError === "5xx") {
    return errorResponse(503, "要約APIが一時的に利用できません。", "UNAVAILABLE");
  }

  if (forceError === "validation") {
    return errorResponse(400, "要約APIの入力検証エラーです。", "VALIDATION", false);
  }

  if (!revisionId) {
    return errorResponse(400, "revisionId は必須です。", "VALIDATION", false);
  }

  const mockSummary = summaryMockByRevisionId[revisionId];
  if (mockSummary) {
    return NextResponse.json<SummaryApiRouteResponse>(
      {
        ok: true,
        data: { revisionId, summary: mockSummary },
      },
      { headers: SUCCESS_CACHE }
    );
  }

  const revision = getLawRevisionById(revisionId);
  if (!revision) {
    return errorResponse(404, "要約データが見つかりませんでした。", "NOT_FOUND", false);
  }
  const generated = recordedRevisionSummary(revision);
  return NextResponse.json<SummaryApiRouteResponse>(
    {
      ok: true,
      data: { revisionId, summary: generated },
    },
    { headers: SUCCESS_CACHE }
  );
}
