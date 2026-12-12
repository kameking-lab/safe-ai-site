// 手計算で決めた答えを画面と検算テストで共有する。計算エンジンからは生成しない。
type WorkedExample = {
  input: Record<string, unknown>;
  explanation: string;
  output: string;
  answer: number;
  unit: string;
};

export const workedExamples: Record<string, WorkedExample> = {
  "concrete-quantity": {
    input: { shape: "rectangular", length: 4, width: 2, height: 0.25, dimensionUnit: "m", quantity: 2, lossPercent: 5, truckCapacityM3: 4 },
    explanation: "4 m × 2 m × 0.25 m の直方体が2個で4 m³。ロス5%を加えると4.2 m³です。1台4 m³なら残り0.2 m³にも車両が必要です。",
    output: "truckCount", answer: 2, unit: "台",
  },
  "excavation-backfill": {
    input: { shape: "sloped-trench", length: 6, width: 2, depth: 2, dimensionUnit: "m", sideSlopeHorizontalPerVertical: 0.5, structureVolume: 4, baseMaterialVolume: 2, deductionVolumeUnit: "m3" },
    explanation: "深さ2 m、左右の法勾配が鉛直1に対して水平0.5なら底幅2 m、上幅4 m。平均幅3 m × 深さ2 m × 延長6 m から構造物4 m³と基礎材2 m³を引きます。",
    output: "backfillVolumeM3", answer: 30, unit: "m³",
  },
  "average-end-area": {
    input: { segments: [{ startArea: 0, endArea: 6, length: 4 }, { startArea: 6, endArea: 6, length: 3 }], areaUnit: "m2", lengthUnit: "m" },
    explanation: "断面積が0から6 m²に直線的に増える4 m区間は三角形の面積と同じ考え方で12 m³。続く断面積6 m²一定の3 m区間は18 m³です。両区間を足します。",
    output: "totalVolumeM3", answer: 30, unit: "m³",
  },
  "earthwork-conversion-dump-trucks": {
    input: { bankVolume: 20, bankVolumeUnit: "m3", bulkingFactor: 1.25, compactionFactor: 0.9, density: 1.6, densityUnit: "t/m3", densityState: "loose", truckPayload: 10, truckPayloadUnit: "t", loadingRatePercent: 80 },
    explanation: "地山20 m³を1.25倍にほぐすと25 m³。ほぐした状態の密度を1.6 t/m³とすると40 tです。1台10 tの80%を積む想定で40 ÷ 8を計算します。",
    output: "truckCount", answer: 5, unit: "台",
  },
  "aggregate-base-quantity": {
    input: { area: 25, areaUnit: "m2", thickness: 120, thicknessUnit: "mm", density: 2, densityUnit: "t/m3", lossPercent: 10, vehicleCapacity: 5, vehicleCapacityUnit: "t" },
    explanation: "厚さ120 mmを0.12 mに直すと、25 m²で3 m³。ロス10%を加えた3.3 m³に仮の密度2 t/m³を掛けます。",
    output: "requiredMassT", answer: 6.6, unit: "t",
  },
  "asphalt-mixture-quantity": {
    input: { area: 50, areaUnit: "m2", thickness: 40, thicknessUnit: "mm", density: 2300, densityUnit: "kg/m3", lossPercent: 0, vehicleCapacity: 5, vehicleCapacityUnit: "t" },
    explanation: "50 m² × 0.04 m（40 mm）で2 m³。ロスを見込まず、締固め後の密度を2,300 kg/m³と仮定すると4,600 kgです。1,000で割ってtに直します。",
    output: "requiredMassT", answer: 4.6, unit: "t",
  },
  "rebar-weight": {
    input: { barType: "deformed", barDesignation: "D13", length: 5, lengthUnit: "m", quantity: 4 },
    explanation: "異形鉄筋D13を長さ5 mで4本使うと総延長は20 mです。根拠資料の規格表から単位質量0.995 kg/mを使い、20を掛けます。",
    output: "totalMassKg", answer: 19.9, unit: "kg",
  },
  "rebar-spacing": {
    input: { constructionWidth: 1116, leftCover: 50, rightCover: 50, requestedPitch: 200, barLength: 3000, diameterMm: 16, barType: "round", dimensionUnit: "mm", layers: 2 },
    explanation: "幅1,116 mmから左右のかぶり各50 mmと丸鋼の直径16 mmを引くと中心間は1,000 mm。200 mm間隔で5区間、両端を含めて6本です。2段分を数えます。",
    output: "totalBars", answer: 12, unit: "本",
  },
  "formwork-area": {
    input: { shape: "beam", length: 5, width: 0.4, height: 0.6, dimensionUnit: "m", deductionArea: 1, deductionAreaUnit: "m2", faces: 1, quantity: 3 },
    explanation: "長さ5 mの梁で高さ0.6 mの側面2面は計6 m²、幅0.4 mの底面は2 m²。1本ごとに1 m²を控除し、3本分を合計します。",
    output: "totalAreaM2", answer: 21, unit: "m²",
  },
  "slope-angle-length": {
    input: { mode: "rise-run", horizontalDistance: 4, rise: -3, lengthUnit: "m" },
    explanation: "水平4 mで3 m下がる坂は勾配が−75%です。斜長は直角三角形の斜辺なので、4²＋(−3)²＝25の正の平方根を取ります。",
    output: "slopedLengthM", answer: 5, unit: "m",
  },
  "drainage-slope": {
    input: { length: 25, lengthUnit: "m", gradeMode: "percent", gradeValue: 2, referencePoint: "end", referenceElevationM: 8, flowDirection: "start-to-end", intervalCount: 5 },
    explanation: "始点から終点に向かって2%下がる25 mの区間は高低差0.5 m。終点の標高8 mから上流へ戻るので、始点の標高は差を足して求めます。",
    output: "startElevationM", answer: 8.5, unit: "m",
  },
  "scale-coordinate": {
    input: { mode: "coordinate", x1: 10, y1: 20, x2: 10, y2: 15, coordinateUnit: "m" },
    explanation: "Xを北、Yを東とする平面で、(10, 20) mから(10, 15) mへ進むと真西に5 m移動します。北を0°にして時計回りに測ると直角3つ分です。",
    output: "azimuthDegrees", answer: 270, unit: "°",
  },
  "polygon-area": {
    input: { points: [{x:0,y:0},{x:4,y:0},{x:4,y:1},{x:2,y:1},{x:2,y:3},{x:0,y:3}] },
    explanation: "座標をm単位で (0,0) → (4,0) → (4,1) → (2,1) → (2,3) → (0,3) とたどります。L字の面積は4 m × 3 mの長方形から2 m四方を引いても求められます。",
    output: "areaM2", answer: 8, unit: "m²",
  },
  "paint-quantity": {
    input: { area: 40, coats: 2, consumption: 0.125, packMass: 5, lossPercent: 1 },
    explanation: "40 m²に1回あたり0.125 kg/m²で2回塗ると10 kg。ロス1%を足すと10.1 kgなので、5 kg入り2缶では0.1 kg足りません。",
    output: "packCount", answer: 3, unit: "個",
  },
  "curing-sheet-quantity": {
    input: { coverLength: 5.8, coverWidth: 2, pieceWidth: 2, pieceLength: 3, overlap: 0.2, lossPercent: 0 },
    explanation: "5.8 m × 2 mを3 m × 2 mのシートで覆います。長辺同士を同じ方向に揃えると、継ぎ目で0.2 m重ねても3＋3−0.2＝5.8 mに届きます。予備は含めません。",
    output: "purchaseCount", answer: 2, unit: "枚",
  },
  "board-panel-quantity": {
    input: { coverLength: 3.64, coverWidth: 1.82, pieceWidth: 910, pieceLength: 1820, overlap: 0, lossPercent: 5 },
    explanation: "3.64 m × 1.82 mの面に910 mm × 1,820 mmの板を重ねずに並べると、横に4枚で覆えます。予備5%を加えた4.2枚を整数に切り上げます。",
    output: "purchaseCount", answer: 5, unit: "枚",
  },
  "wire-mesh-quantity": {
    input: { coverLength: 4, coverWidth: 4, pieceWidth: 2, pieceLength: 2, overlap: 0.1, lossPercent: 0 },
    explanation: "4 m四方を2 m四方のメッシュで覆います。重ね幅を0.1 mと仮定すると2枚では3.9 mまでしか届かず、縦横とも3枚必要です。予備は含めません。",
    output: "purchaseCount", answer: 9, unit: "枚",
  },
};
