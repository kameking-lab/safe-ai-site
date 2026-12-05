"use client";

import dynamic from "next/dynamic";
import type {
  AnalyticsAggregates,
  TypeComposition,
} from "@/lib/accidents-analytics";

const AnalyticsDashboardImpl = dynamic(
  () =>
    import("./AnalyticsDashboardImpl").then((m) => m.AnalyticsDashboardImpl),
  {
    ssr: false,
    loading: () => (
      <div aria-hidden="true" className="mx-auto max-w-7xl space-y-4 px-4 py-6 sm:px-6 lg:px-8">
        <div className="ui-skel h-8 w-2/3 rounded" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="ui-skel h-24 rounded-lg" />
          ))}
        </div>
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="ui-skel h-72 rounded-lg" />
        ))}
      </div>
    ),
  },
);

export function AnalyticsDashboard({
  aggregates,
  typeComposition,
}: {
  aggregates: AnalyticsAggregates;
  typeComposition: TypeComposition | null;
}) {
  return (
    <AnalyticsDashboardImpl
      aggregates={aggregates}
      typeComposition={typeComposition}
    />
  );
}
