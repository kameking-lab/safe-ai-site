import { expect, it } from "vitest";
import { sampleHazards } from "./photo-sample";
import { photoCsv } from "./photo-csv";
import type { PhotoRecord } from "./photo-ky";

it("writes one row per pair with blanks, marks and skipped serious candidates", () => {
  const record: PhotoRecord = {
    id: "r",
    areaId: "kanagawa-yokohama",
    areaLabel: "横浜市",
    workDate: "2026-12-05",
    weather: "晴れ 18℃",
    work: "足場の塗装",
    photo: "",
    items: [
      { ...sampleHazards[0], origin: "ai" },
      {
        hazard: "=脚立から落ちる",
        measure: "",
        likelihood: null,
        severity: null,
        residualLikelihood: null,
        residualSeverity: null,
        origin: "added",
      },
    ],
    participants: [
      { name: "山田", kind: "sign", image: "data:x" },
      { name: "佐藤", kind: "face", image: "data:y" },
    ],
    createdAt: "2026-12-05T00:00:00.000Z",
    leader: "佐藤",
    goal: '手すりを"先に" ヨシ！',
    skipped: [{ hazard: "開口部から墜落する", measure: "蓋をする" }],
  };
  const csv = photoCsv([record]);
  expect(csv.startsWith("\uFEFF")).toBe(true);
  const lines = csv.slice(1).trimEnd().split("\r\n");
  expect(lines).toHaveLength(3);
  expect(lines[1]).toContain('"手すりを""先に"" ヨシ！"');
  expect(lines[1]).toContain('"AI","床端に手すりと中桟を先に付ける","3","3","1","3"');
  expect(lines[1]).toContain('"山田、佐藤","開口部から墜落する"');
  // 未記入はそのまま「未記入」。式に見える文字は先頭に ' を付ける。
  expect(lines[2]).toContain(
    `"'=脚立から落ちる","追加","未記入","未記入","未記入","未記入","未記入"`,
  );
});
