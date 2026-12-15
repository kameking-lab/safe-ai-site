import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { useEffect } from "react";
import { afterEach, it, expect, onTestFinished, vi } from "vitest";
import { sampleHazards } from "@/lib/ky/photo-sample";
import { jstDateTimeParts } from "@/lib/ky/zero-friction-types";
import {
  getPhotoDraft,
  putLocalPhoto,
} from "@/lib/ky/photo-local";
import { exportPhoto, exportPhotoPeriod } from "@/lib/ky/photo-pdf";
import { ParticipantInput } from "./participant";
import { measureLevel, offlineMessage, PhotoKy } from "./photo-ky";
vi.mock("./photo-editor", () => ({
  PhotoEditor: ({
    onReady,
    sample,
  }: {
    onReady: (s: string) => void;
    sample: boolean;
  }) => {
    useEffect(() => {
      if (sample) onReady("data:image/jpeg;base64,fixture");
    }, [onReady, sample]);
    return (
      <button onClick={() => onReady("data:image/jpeg;base64,fixture")}>
        写真を用意
      </button>
    );
  },
}));
vi.mock("@/lib/ky/photo-local", () => ({
  putLocalPhoto: vi.fn(),
  deleteLocalPhoto: vi.fn(async () => {}),
  localPhotos: vi.fn(async () => []),
  getPhotoDraft: vi.fn(async () => null),
  putPhotoDraft: vi.fn(async () => {}),
  clearPhotoDraft: vi.fn(async () => {}),
}));
vi.mock("@/lib/ky/photo-pdf", () => ({
  photoPdfPages: vi.fn(async () => ["sheet"]),
  exportPhoto: vi.fn(async () => {}),
  sharePhoto: vi.fn(async () => {}),
  exportPhotoPeriod: vi.fn(async () => {}),
}));
afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.mocked(putLocalPhoto).mockReset();
  vi.mocked(getPhotoDraft).mockReset();
  vi.mocked(getPhotoDraft).mockResolvedValue(null);
});
const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));
const goToCandidates = "危険と対策の候補を出す";
const finish = "確認できた・KY用紙にする";
const areaId = "kanagawa-yokohama";
function enterWork(text: string) {
  fireEvent.change(screen.getByRole("textbox", { name: "作業の内容" }), { target: { value: text } });
}
function crew(name = "確認 太郎") {
  fireEvent.change(screen.getByRole("textbox", { name: "参加者を追加" }), { target: { value: name } });
  click("＋ 追加");
  fireEvent.click(screen.getByRole("checkbox", { name: "内容を確かめました" }));
}

it("文章だけで候補を出し、サインなしで端末に記録する", async () => {
  const fetch = vi.fn(async () => Response.json({}, { status: 503 }));
  vi.stubGlobal("fetch", fetch);
  render(<PhotoKy scope={null} pro={false} cloud={false} />);
  if (PUBLIC_COMMERCE_PAUSED) expect(screen.getByRole("button", { name: "写真を用意" })).toBeTruthy();
  else expect(screen.getByRole("link", { name: "写真を撮る" }).getAttribute("href")).toContain("/auth/signin");
  enterWork("足場で外壁を塗装する");
  click(goToCandidates);
  await screen.findByRole("heading", { name: "危険と対策を選ぶ" });
  expect(screen.getAllByText("文章から").length).toBeGreaterThan(0);
  expect(fetch.mock.calls).toHaveLength(0);
  fireEvent.click(screen.getByRole("button", { name: /つでみんなに確認/ }));
  crew();
  click(finish);
  await screen.findByRole("heading", { name: "KY用紙ができました" });
  expect(putLocalPhoto).toHaveBeenCalledWith("local-ky", expect.objectContaining({
    work: "足場で外壁を塗装する",
    participants: [{ name: "確認 太郎", kind: "check", image: "" }],
  }));
});

it("写真で採用した3組を確認・記録・PDFへ同じ順で渡す", async () => {
  const fetch = vi.fn(async (url: string, init?: RequestInit) => {
    if (url === "/api/ky/photo-analyze") {
      expect(JSON.parse(String(init?.body))).toEqual(expect.objectContaining({
        image: "fixture", work: "足場の作業", consent: true,
      }));
      return Response.json({ work: "足場の塗装", hazards: sampleHazards });
    }
    return Response.json({}, { status: 503 });
  });
  vi.stubGlobal("fetch", fetch);
  localStorage.setItem("safe-ai:coarse-area-id:v1", areaId);
  render(<PhotoKy scope="member" pro={false} cloud={false} />);
  enterWork("足場の作業");
  click("写真を用意");
  expect(screen.getByText(/写真はGoogle Geminiで処理します/)).toBeTruthy();
  expect(screen.getByRole("link", { name: "プライバシー" }).getAttribute("href")).toBe("/privacy");
  click(goToCandidates);
  await screen.findByRole("heading", { name: "危険と対策を選ぶ" });
  const selected = screen.getAllByRole("button", { pressed: true }).filter((button) => button.className.includes("pk-candidate"));
  expect(selected).toHaveLength(3);
  const expected = selected.map((button) => button.querySelector("strong")?.textContent);
  click("この3つでみんなに確認");
  const confirmed = screen.getByRole("list", { name: "今日の危険と対策" });
  expect(within(confirmed).getAllByRole("listitem").map((item) => item.querySelector("strong")?.textContent)).toEqual(expected);
  crew();
  click(finish);
  await screen.findByRole("heading", { name: "KY用紙ができました" });
  const record = vi.mocked(putLocalPhoto).mock.calls[0][1];
  expect(record.items.map((pair) => pair.hazard)).toEqual(expected);
  click("PDF保存");
  await waitFor(() => expect(exportPhoto).toHaveBeenCalledWith(record, false));
});

it("Proの写真記録は任意のクラウド保存を残し、参加確認だけでも保存できる", async () => {
  const writes: unknown[] = [];
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    if (url === "/api/ky/photo-analyze") return Response.json({ work: "足場の塗装", hazards: sampleHazards });
    if (url === "/api/ky/photo-records" && init?.method === "POST") {
      writes.push(JSON.parse(String(init.body)));
      return Response.json({}, { status: 201 });
    }
    return Response.json({}, { status: 503 });
  }));
  render(<PhotoKy scope="member" pro cloud initialAreaId={areaId} />);
  click("写真を用意");
  click(goToCandidates);
  fireEvent.click(await screen.findByRole("button", { name: "この3つでみんなに確認" }));
  crew();
  expect(screen.getByRole("button", { name: "この端末だけに保存" })).toBeTruthy();
  click("同意して保存");
  await screen.findByRole("heading", { name: "KY用紙ができました" });
  expect(writes).toEqual([expect.objectContaining({
    participants: [{ name: "確認 太郎", kind: "check", image: "" }], pages: ["sheet"],
  })]);
  expect(putLocalPhoto).not.toHaveBeenCalled();
});

it("解析の通信失敗から同一の操作IDで再試行できる", async () => {
  const ids: string[] = [];
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    if (url !== "/api/ky/photo-analyze") return Response.json({}, { status: 503 });
    ids.push(new Headers(init?.headers).get("x-operation-id") ?? "");
    if (ids.length === 1) throw new TypeError("network");
    return Response.json({ work: "足場の組立", hazards: sampleHazards });
  }));
  render(<PhotoKy scope="member" pro={false} cloud={false} initialAreaId={areaId} />);
  click("写真を用意");
  click(goToCandidates);
  await screen.findByText(offlineMessage);
  expect(document.activeElement).toBe(screen.getByRole("button", { name: goToCandidates }));
  click(goToCandidates);
  await screen.findByRole("heading", { name: "危険と対策を選ぶ" });
  expect(ids[0]).toBeTruthy();
  expect(ids[1]).toBe(ids[0]);
});

it("既存の写真KYの下書きから作業、候補、確認者を復元する", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({}, { status: 503 })));
  vi.mocked(getPhotoDraft).mockResolvedValue({
    savedAt: new Date().toISOString(), step: 3, areaId, placeLabel: "横浜市",
    date: jstDateTimeParts().date, weather: "未確認", description: "足場点検", work: "足場点検",
    photo: "data:image/jpeg;base64,fixture", faces: 0, hazards: sampleHazards,
    selected: [0, 1, 2], participants: [], analysisKey: "保存済み", leader: "記録 太郎",
  });
  render(<PhotoKy scope="member" pro={false} cloud={false} />);
  await screen.findByRole("heading", { name: "みんなで読み上げて確認" });
  expect(screen.getByRole("textbox", { name: "職長（確認者）" })).toHaveProperty("value", "記録 太郎");
  expect(within(screen.getByRole("list", { name: "今日の危険と対策" })).getAllByRole("listitem")).toHaveLength(3);
});

it("maps measures to control levels for the paper form", () => {
  expect(measureLevel("ヘルメットを着用する")).toBe("ppe");
  expect(measureLevel("歩行帯と台車の通路を分ける")).toBe("engineering");
  expect(measureLevel("不要な段差を撤去する")).toBe("elimination");
  expect(measureLevel("前方が見える高さで運ぶ")).toBe("administrative");
});

it("waits 2.5 seconds between strokes before adding a signature", () => {
  vi.useFakeTimers();
  try {
    const ctx = Object.fromEntries(["fillRect", "beginPath", "moveTo", "lineTo", "stroke"].map((method) => [method, vi.fn()]));
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/jpeg;base64,fixture");
    HTMLElement.prototype.setPointerCapture = vi.fn();
    HTMLElement.prototype.scrollIntoView = vi.fn();
    const add = vi.fn();
    render(
      <ParticipantInput
        scope="timer"
        sample
        onAdd={add}
        onPending={vi.fn()}
      />,
    );
    const pad = screen.getByLabelText("手書きサイン欄");
    const sign = () => {
      fireEvent.pointerDown(pad, { pointerId: 1 });
      fireEvent.pointerMove(pad, { pointerId: 1 });
      fireEvent.pointerUp(pad, { pointerId: 1 });
    };
    expect(localStorage.getItem("ky-photo:names:timer")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "見本 太郎" }));
    expect(HTMLElement.prototype.scrollIntoView).toHaveBeenCalled();
    sign();
    act(() => vi.advanceTimersByTime(2400));
    sign();
    act(() => vi.advanceTimersByTime(2400));
    expect(add).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(200));
    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({ name: "見本 太郎", kind: "sign" }),
    );
    // The sample never writes names to this device.
    expect(localStorage.getItem("ky-photo:names:timer")).toBeNull();
  } finally {
    vi.useRealTimers();
  }
});

it("asks for a name before opening the face camera", () => {
  render(<ParticipantInput scope="t" onAdd={vi.fn()} onPending={vi.fn()} />);
  fireEvent.click(screen.getByLabelText("顔写真を撮る"));
  expect(screen.getByRole("alert").textContent).toBe(
    "先に名前を選んでください",
  );
});

it("bundles a period of records into one PDF or a CSV for Pro", async () => {
  const record = {
    id: "f77005d7-1132-498e-aa92-bcef40cd21ac",
    areaId: "kanagawa-yokohama",
    areaLabel: "神奈川県 横浜市",
    workDate: "2026-12-05",
    weather: "晴れ",
    work: "足場の塗装",
    photo: "",
    items: [{ ...sampleHazards[0], origin: "ai" }],
    participants: [{ name: "山田", kind: "sign", image: "https://x.test/s" }],
    createdAt: "2026-12-05T00:00:00.000Z",
    leader: "佐藤",
  };
  const fetchMock = vi.fn(async (url: string) =>
    url.startsWith("/api/ky/photo-records?offset=")
      ? Response.json({
          records: [
            { id: record.id, work_date: "2026-12-05", area_label: "横浜市" },
          ],
          pdfOnly: false,
          nextOffset: null,
        })
      : url.startsWith("/api/ky/photo-records?from=")
        ? Response.json({ ids: [record.id] })
        : url === "/api/ky/photo-records?id=" + record.id
          ? Response.json({ pdfOnly: false, record })
          : Response.json({}, { status: 503 }),
  );
  vi.stubGlobal("fetch", fetchMock);
  let saved: Blob | null = null;
  const urls = URL as unknown as Record<string, unknown>;
  const original = {
    createObjectURL: urls.createObjectURL,
    revokeObjectURL: urls.revokeObjectURL,
  };
  onTestFinished(() => {
    Object.assign(urls, original);
  });
  Object.assign(urls, {
    createObjectURL: (b: Blob) => {
      saved = b;
      return "blob:x";
    },
    revokeObjectURL: () => {},
  });
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  HTMLElement.prototype.scrollIntoView = vi.fn();
  localStorage.setItem("ky-photo:areas:member", '["kanagawa-yokohama"]');
  render(<PhotoKy cloud pro scope="member" />);
  click("記録");
  await screen.findByRole("button", { name: "開く" });
  fireEvent.change(screen.getByLabelText("から"), {
    target: { value: "2026-12-01" },
  });
  fireEvent.change(screen.getByLabelText("まで"), {
    target: { value: "2026-12-31" },
  });
  click("CSV");
  await waitFor(() => expect(saved).not.toBeNull());
  const csv = await (saved as unknown as Blob).text();
  expect(csv).toContain('"2026-12-05","神奈川県 横浜市","足場の塗装"');
  expect(
    fetchMock.mock.calls.some(
      ([u]) => u === "/api/ky/photo-records?from=2026-12-01&to=2026-12-31",
    ),
  ).toBe(true);
  click("PDF");
  await waitFor(() =>
    expect(exportPhotoPeriod).toHaveBeenCalledWith(
      [record],
      "2026-12-01",
      "2026-12-31",
    ),
  );
});
