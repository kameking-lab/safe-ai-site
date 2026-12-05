"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { OfficialAreaCombobox } from "@/components/official-area-combobox";

const OfficialWbgtStatus = dynamic(
  () => import("@/components/home-safety-cockpit/area-heat-status").then((module) => module.OfficialWbgtStatus),
  { loading: () => <p role="status" className="mt-3 text-sm">暑さ指数を読み込み中</p> },
);

export function HeatAreaStatus() {
  const [areaId, setAreaId] = useState<string | null>(null);

  return (
    <div data-heat-area-picker="" className="mt-2 space-y-3">
      <OfficialAreaCombobox
        id="heat-area"
        label="現場の地域"
        selectedAreaId={areaId}
        onSelect={(area) => setAreaId(area.id)}
      />
      {areaId && <OfficialWbgtStatus key={areaId} areaId={areaId} />}
    </div>
  );
}
