import { analysisMetadata, VerifiedAnalysis, type AnalysisProps } from "@/components/fatal-accidents/verified-analysis";

export const metadata = analysisMetadata("industry");

export default async function AnalysisPage({ searchParams }: AnalysisProps) {
  return <VerifiedAnalysis axis="industry" group={(await searchParams).group} />;
}
