import Link from "next/link";

export const analysisPaths = {
  industry: "/fatal-accidents/by-industry",
  type: "/fatal-accidents/by-type",
};
export type AnalysisAxis = keyof typeof analysisPaths;
export const labels = { industry: "業種", type: "事故の型" };

export const groupUrl = (axis: AnalysisAxis, group: string) =>
  `${analysisPaths[axis]}?group=${encodeURIComponent(group)}#detail`;

export function FatalAnalysisNav({ current }: { current?: AnalysisAxis }) {
  return (
    <nav aria-label="照合済み死亡災害の分析" className="my-3 flex flex-wrap items-center gap-2 text-sm">
      <span className="mr-1 font-bold">照合済み死亡災害の分析</span>
      {(["industry", "type"] as const).map((axis) => (
        <Link key={axis} href={analysisPaths[axis]} aria-current={axis === current ? "page" : undefined}
          className="inline-flex min-h-11 items-center rounded-lg border border-teal-700 px-4 font-bold text-teal-800 hover:bg-teal-50 aria-[current=page]:bg-teal-800 aria-[current=page]:text-white">
          {labels[axis]}別
        </Link>
      ))}
    </nav>
  );
}
