import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { useEffect } from "react";
import { afterEach, it, expect, vi } from "vitest";
import { sampleHazards } from "@/lib/ky/photo-sample";
import { putLocalPhoto } from "@/lib/ky/photo-local";
import * as images from "@/lib/ky/photo-image";
import { ParticipantInput } from "./participant";
import { PhotoKy } from "./photo-ky";
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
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
  localPhotos: vi.fn(async () => []),
}));
vi.mock("@/lib/ky/photo-pdf", () => ({
  photoPdfPages: vi.fn(async () => ["sheet"]),
}));
afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.mocked(putLocalPhoto).mockReset();
});
const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));
it.each(["sample", "text", "pro"])(
  "opens the top three, edits inline, collects a signature and auto-saves (%s)",
  async (mode) => {
    const demo = mode === "sample",
      pro = mode === "pro";
    const writes: Record<string, unknown>[] = [];
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url === "/api/ky/photo-analyze")
        return Response.json({
          work: "荷運び",
          hazards: [...sampleHazards.slice(3), ...sampleHazards.slice(0, 3)],
        });
      if (url === "/api/ky/photo-records" && init?.method === "POST") {
        writes.push(JSON.parse(String(init.body)));
        return Response.json({}, { status: writes.length === 1 ? 503 : 201 });
      }
      return Response.json({}, { status: 503 });
    });
    vi.stubGlobal("fetch", fetchMock);
    const ctx = {
      fillRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
    };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
      () => ctx as unknown as CanvasRenderingContext2D,
    );
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue(
      "data:image/jpeg;base64,fixture",
    );
    HTMLElement.prototype.scrollIntoView = vi.fn();
    HTMLElement.prototype.setPointerCapture = vi.fn();
    const scope = demo ? "sample" : "member";
    localStorage.setItem(
      "ky-photo:names:" + scope,
      JSON.stringify(["見本 太郎"]),
    );
    if (!demo)
      localStorage.setItem("ky-photo:areas:member", '["kanagawa-yokohama"]');
    render(<PhotoKy cloud={pro} pro={pro} scope={demo ? null : "member"} />);
    if (demo) click("見本で試す");
    else
      fireEvent.change(screen.getByRole("textbox", { name: /防ぎたい危険/ }), {
        target: { value: "通路で荷物を台車で運ぶ" },
      });
    click("危険を探す");
    await screen.findByRole("heading", { name: "3組" });
    const rows = screen
      .getAllByRole("button")
      .filter((b) => b.classList.contains("pk-candidate"));
    expect(rows.map((b) => b.getAttribute("aria-pressed"))).toEqual([
      "true",
      "true",
      "true",
      "false",
      "false",
      "false",
    ]);
    for (const [i, h] of sampleHazards.slice(0, 3).entries())
      expect(rows[i].textContent).toContain(h.hazard);
    fireEvent.click(rows[4]);
    expect(rows[4].textContent).toContain("優先3");
    fireEvent.click(rows[2]);
    fireEvent.click(rows[1]);
    expect(
      screen.getByRole("button", { name: "この3組で進む" }),
    ).toHaveProperty("disabled", true);
    fireEvent.click(rows[3]);
    expect(rows[3].textContent).toContain("優先3");
    click("優先1を直す");
    expect(screen.getByRole("heading", { name: "3組" })).toBeTruthy();
    const first = screen.getByRole("group", { name: "優先 1" });
    expect(within(first).getByRole("heading", { name: "対策前" })).toBeTruthy();
    expect(within(first).getByRole("heading", { name: "対策後" })).toBeTruthy();
    fireEvent.change(within(first).getByLabelText("危険"), {
      target: { value: "荷を落とす" },
    });
    fireEvent.change(within(first).getByLabelText("対策"), {
      target: { value: "荷を低くする" },
    });
    const likelihood = (phase: string, v: string) =>
      fireEvent.click(
        within(
          within(first).getByRole("group", { name: phase + "の可能性" }),
        ).getByRole("button", { name: v }),
      );
    likelihood("対策前", "1");
    likelihood("対策後", "3");
    expect(
      screen.getByRole("button", { name: "この3組で進む" }),
    ).toHaveProperty("disabled", true);
    likelihood("対策後", "1");
    click("この3組で進む");
    expect(screen.getByRole("button", { name: "記録を作る" })).toHaveProperty(
      "disabled",
      true,
    );
    click("見本 太郎");
    expect(screen.getByLabelText("参加者の名前")).toHaveProperty(
      "value",
      "見本 太郎",
    );
    const pad = screen.getByLabelText("手書きサイン欄");
    for (let i = 0; i < 2; i++) {
      fireEvent.pointerDown(pad, { pointerId: 1 });
      fireEvent.pointerMove(pad, { pointerId: 1 });
      fireEvent.pointerUp(pad, { pointerId: 1 });
    }
    await waitFor(
      () =>
        expect(
          screen.getByRole("button", { name: "記録を作る" }),
        ).toHaveProperty("disabled", false),
      { timeout: 2500 },
    );
    expect(screen.getByLabelText("参加者の名前")).toHaveProperty("value", "");
    click("記録を作る");
    if (pro) {
      await screen.findByText("サーバーに保存できませんでした。");
      expect(screen.getByRole("heading", { name: "参加者" })).toBeTruthy();
      click("記録を作る");
    }
    await screen.findByRole("heading", { name: "記録" });
    expect(screen.getByAltText("手書きサイン")).toBeTruthy();
    expect(screen.getByText("荷を低くする")).toBeTruthy();
    expect(screen.getAllByRole("button").map((b) => b.textContent)).toEqual([
      "PDF",
      "印刷",
      "KY用紙へ",
    ]);
    expect(Boolean(screen.queryByAltText("KYの現場写真"))).toBe(demo);
    const expected = {
      participants: [
        {
          name: "見本 太郎",
          kind: "sign",
          image: "data:image/jpeg;base64,fixture",
        },
      ],
      items: [
        {
          ...sampleHazards[0],
          hazard: "荷を落とす",
          measure: "荷を低くする",
          likelihood: 1,
        },
        sampleHazards[2],
        sampleHazards[3],
      ],
    };
    if (pro) {
      expect(writes).toHaveLength(2);
      expect(writes[1]).toEqual(writes[0]);
      expect(writes[1]).toMatchObject(expected);
      expect(putLocalPhoto).not.toHaveBeenCalled();
    } else {
      expect(putLocalPhoto).toHaveBeenCalledTimes(1);
      expect(putLocalPhoto).toHaveBeenCalledWith(
        scope,
        expect.objectContaining(expected),
      );
    }
    if (demo) expect(fetchMock).not.toHaveBeenCalled();
  },
);
it("sends the approved photo only after consent and keeps the registered address on the device", async () => {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) =>
    String(input).includes("photo-analyze")
      ? Response.json({ work: "荷運び", hazards: sampleHazards })
      : Response.json({}, { status: 503 }),
  );
  vi.stubGlobal("fetch", fetchMock);
  HTMLElement.prototype.scrollIntoView = vi.fn();
  try {
    render(<PhotoKy cloud={false} pro={false} scope="test-member" />);
    fireEvent.change(screen.getByLabelText("住所から登録"), {
      target: { value: "神奈川県横浜市中区一丁目" },
    });
    fireEvent.click(screen.getAllByRole("button", { name: /を登録$/ })[0]);
    click("写真を用意");
    const submit = screen.getByRole("button", {
      name: "危険を探す",
    }) as HTMLButtonElement;
    expect(submit.disabled).toBe(false);
    fireEvent.change(screen.getByLabelText(/防ぎたい危険/), {
      target: { value: "荷運び" },
    });
    fireEvent.click(submit);
    expect(
      fetchMock.mock.calls.some(([u]) => String(u).includes("photo-analyze")),
    ).toBe(false);
    click("同意して送る");
    await screen.findByRole("heading", { name: "3組" });
    const calls = (
      fetchMock.mock.calls as unknown as [string, RequestInit][]
    ).filter(([url]) => url === "/api/ky/photo-analyze");
    expect(calls).toHaveLength(1);
    expect(JSON.parse(String(calls[0][1].body))).toEqual({
      consent: true,
      work: "荷運び",
      weather: "未確認",
      image: "fixture",
    });
    expect(localStorage.getItem("ky-photo:ai-consent:v1:test-member")).toBe(
      "yes",
    );
  } finally {
    vi.unstubAllGlobals();
    localStorage.clear();
  }
});

it("opens a registered place directly and submits text without image consent", async () => {
  const mock = vi.fn(async (url: string, _init?: RequestInit) =>
    url === "/api/ky/photo-analyze"
      ? Response.json({ work: "塗装", hazards: sampleHazards })
      : Response.json({}, { status: 503 }),
  );
  vi.stubGlobal("fetch", mock);
  HTMLElement.prototype.scrollIntoView = vi.fn();
  localStorage.setItem(
    "ky-photo:areas:member",
    JSON.stringify(["kanagawa-yokohama", "tokyo-shinjuku"]),
  );
  try {
    render(<PhotoKy scope="member" pro={false} cloud={false} />);
    expect(screen.queryByLabelText("住所から登録")).toBeNull();
    const context = screen.getByRole("button", { name: /横浜市・天気 未確認/ });
    fireEvent.click(context);
    click("東京都 新宿区");
    fireEvent.change(screen.getByLabelText("作業日"), {
      target: { value: "2026-12-03" },
    });
    click("2026-12-03・東京都 新宿区・天気 未確認");
    expect(screen.queryByRole("checkbox")).toBeNull();
    const submit = screen.getByRole("button", {
      name: "危険を探す",
    }) as HTMLButtonElement;
    const input = screen.getByRole("textbox", { name: /防ぎたい危険/ });
    expect(submit.disabled).toBe(true);
    fireEvent.change(input, { target: { value: "特に墜落を防ぎたい" } });
    expect(submit.disabled).toBe(false);
    fireEvent.click(submit);
    await screen.findByRole("heading", { name: "3組" });
    const calls = mock.mock.calls.filter(
      ([url]) => url === "/api/ky/photo-analyze",
    );
    expect(calls).toHaveLength(1);
    expect(JSON.parse(String(calls[0][1]?.body))).toEqual({
      work: "特に墜落を防ぎたい",
      weather: "未確認",
    });
    expect(localStorage.getItem("ky-photo:ai-consent:v1:member")).toBeNull();
    click("戻る");
    expect(
      (
        screen.getByRole("textbox", {
          name: /防ぎたい危険/,
        }) as HTMLTextAreaElement
      ).value,
    ).toBe("特に墜落を防ぎたい");
  } finally {
    vi.unstubAllGlobals();
    localStorage.clear();
  }
});

it("opens the first cloud place when this Pro device has no local places", async () => {
  const areas = Promise.withResolvers<Response>();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      url.endsWith("?areas=1")
        ? areas.promise
        : Response.json({}, { status: 503 }),
    ),
  );
  try {
    render(<PhotoKy scope="cloud-member" pro cloud />);
    expect(screen.queryByLabelText("住所から登録")).toBeNull();
    areas.resolve(Response.json({ areas: ["kanagawa-yokohama"] }));
    await screen.findByRole("button", { name: /横浜市・天気 未確認/ });
    expect(screen.queryByLabelText("住所から登録")).toBeNull();
    expect(
      screen.getByRole("button", { name: /横浜市・天気 未確認/ }),
    ).toBeTruthy();
  } finally {
    vi.unstubAllGlobals();
  }
});

it("adds a new face automatically and recalls the 30 most recent names on reopening", async () => {
  const canvas = document.createElement("canvas");
  vi.spyOn(images, "readPhoto").mockResolvedValue(canvas);
  vi.spyOn(images, "jpegData").mockReturnValue("data:image/jpeg;base64,face");
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    () => ({ fillRect: vi.fn() }) as unknown as CanvasRenderingContext2D,
  );
  const names = Array.from({ length: 30 }, (_, i) => "参加者" + i);
  localStorage.setItem("ky-photo:names:test", JSON.stringify(names));
  const add = vi.fn(),
    pending = vi.fn();
  const mount = () =>
    render(<ParticipantInput scope="test" onAdd={add} onPending={pending} />);
  const view = mount();
  fireEvent.change(screen.getByLabelText("参加者の名前"), {
    target: { value: " 新しい名前 " },
  });
  fireEvent.change(screen.getByLabelText("顔写真を撮る"), {
    target: { files: [new File(["face"], "face.jpg")] },
  });
  await waitFor(() =>
    expect(add).toHaveBeenCalledWith({
      name: "新しい名前",
      kind: "face",
      image: "data:image/jpeg;base64,face",
    }),
  );
  expect(screen.getByLabelText("参加者の名前")).toHaveProperty("value", "");
  view.unmount();
  mount();
  expect(
    within(screen.getByRole("group", { name: "以前の名前" })).getAllByRole(
      "button",
    ),
  ).toHaveLength(30);
  expect(screen.queryByRole("button", { name: "参加者29" })).toBeNull();
  click("新しい名前");
  expect(screen.getByLabelText("参加者の名前")).toHaveProperty(
    "value",
    "新しい名前",
  );
});
