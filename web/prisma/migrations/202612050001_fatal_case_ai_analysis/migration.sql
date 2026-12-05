-- 死亡事故の事例ごとのAIの「原因」と「対策3つ」。検査を通ったものだけ入れる。オーナー承認 2026-12-05。
CREATE TABLE IF NOT EXISTS "FatalCaseAiAnalysis" (
    "caseId" TEXT NOT NULL,
    "cause" TEXT NOT NULL,
    "measures" JSONB NOT NULL,
    "model" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FatalCaseAiAnalysis_pkey" PRIMARY KEY ("caseId")
);
