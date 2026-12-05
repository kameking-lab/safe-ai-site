import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { useEffect } from "react";
import { it, expect, vi } from "vitest";
import { sampleHazards } from "@/lib/ky/photo-sample";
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
const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));
it.each(["sample", "text"])(
  "completes %s selection, scores and signature through the record",
  async (mode) => {
    const demo = mode === "sample";
    const fetchMock = vi.fn(async (url: string) =>
      url === "/api/ky/photo-analyze"
        ? Response.json({ work: "荷運び", hazards: sampleHazards })
        : Response.json({}, { status: 503 }),
    );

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
    try {
      if (!demo)
        localStorage.setItem("ky-photo:areas:member", '["kanagawa-yokohama"]');
      render(
        <PhotoKy cloud={false} pro={false} scope={demo ? null : "member"} />,
      );
      click(demo ? "見本の写真で試す" : "写真・文章で始める");
      if (!demo)
        fireEvent.change(
          screen.getByRole("textbox", { name: /特に防ぎたい危険/ }),
          { target: { value: "通路で荷物を台車で運ぶ" } },
        );
      click("危険を探す");
      await screen.findByRole("heading", { name: "危険を選ぶ" });
      const rows = screen
        .getAllByRole("button")
        .filter((b) => b.classList.contains("pk-candidate"));
      [2, 0, 3].forEach((i) => fireEvent.click(rows[i]));
      click("選んだ3組を確認");
      const first = screen.getByRole("group", { name: "優先 1" });
      expect(
        (within(first).getByLabelText("危険") as HTMLInputElement).value,
      ).toContain("積み荷");
      fireEvent.change(within(first).getByLabelText("対策"), {
        target: { value: "荷を低くする" },
      });
      const group = within(first).getByRole("group", {
        name: "対策後の可能性",
      });
      fireEvent.click(within(group).getByRole("button", { name: "3" }));
      expect(
        (screen.getByRole("button", { name: "参加者へ" }) as HTMLButtonElement)
          .disabled,
      ).toBe(true);
      fireEvent.click(within(group).getByRole("button", { name: "1" }));
      click("参加者へ");
      fireEvent.change(screen.getByLabelText("参加者の名前"), {
        target: { value: "見本 太郎" },
      });
      const pad = screen.getByLabelText("手書きサイン欄");
      fireEvent.pointerDown(pad);
      fireEvent.pointerMove(pad);
      fireEvent.pointerUp(pad);
      click("この参加者を追加");
      click("まとめを見る");
      await waitFor(() =>
        expect(screen.getByText("荷を低くする")).toBeTruthy(),
      );
      expect(screen.getByText("見本 太郎")).toBeTruthy();
      expect(screen.getByRole("button", { name: "PDFで保存" })).toBeTruthy();
      expect(Boolean(screen.queryByAltText("KYの現場写真"))).toBe(demo);
      if (demo) expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      localStorage.clear();
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
    }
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
    click("写真・文章で始める");
    fireEvent.change(screen.getByLabelText("住所から登録"), {
      target: { value: "神奈川県横浜市中区一丁目" },
    });
    fireEvent.click(screen.getAllByRole("button", { name: /を登録$/ })[0]);
    click("写真を用意");
    const submit = screen.getByRole("button", {
      name: "危険を探す",
    }) as HTMLButtonElement;
    expect(submit.disabled).toBe(true);
    fireEvent.change(
      screen.getByLabelText("現場の状況・作業の説明", { exact: false }),
      { target: { value: "荷運び" } },
    );
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(submit);
    await screen.findByRole("heading", { name: "危険を選ぶ" });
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
    click("写真・文章で始める");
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
    const input = screen.getByRole("textbox", { name: /特に防ぎたい危険/ });
    expect(submit.disabled).toBe(true);
    fireEvent.change(input, { target: { value: "特に墜落を防ぎたい" } });
    expect(submit.disabled).toBe(false);
    fireEvent.click(submit);
    await screen.findByRole("heading", { name: "危険を選ぶ" });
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
          name: /特に防ぎたい危険/,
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
    const start = screen.getByRole("button", {
      name: "写真・文章で始める",
    }) as HTMLButtonElement;
    expect(start.disabled).toBe(true);
    areas.resolve(Response.json({ areas: ["kanagawa-yokohama"] }));
    await waitFor(() => expect(start.disabled).toBe(false));
    fireEvent.click(start);
    expect(screen.queryByLabelText("住所から登録")).toBeNull();
    expect(
      screen.getByRole("button", { name: /横浜市・天気 未確認/ }),
    ).toBeTruthy();
  } finally {
    vi.unstubAllGlobals();
  }
});
