import { analysisMetadata, VerifiedAnalysis, type AnalysisProps } from "@/components/fatal-accidents/verified-analysis";

export const metadata = analysisMetadata("type");

export default async function AnalysisPage({ searchParams }: AnalysisProps) {
  return <VerifiedAnalysis axis="type" group={(await searchParams).group} />;
}
