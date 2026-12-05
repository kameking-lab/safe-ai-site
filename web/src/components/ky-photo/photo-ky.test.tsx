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
  deleteLocalPhoto,
  getPhotoDraft,
  putLocalPhoto,
} from "@/lib/ky/photo-local";
import * as images from "@/lib/ky/photo-image";
import { parseKyHandoffFromLocation, readKyHandoff } from "@/lib/ky/handoff";
import { exportPhotoPeriod } from "@/lib/ky/photo-pdf";
import { ParticipantInput } from "./participant";
import { measureLevel, offlineMessage, PhotoKy } from "./photo-ky";
const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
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
    const scope = "member";
    if (!demo) {
      localStorage.setItem(
        "ky-photo:names:" + scope,
        JSON.stringify(["見本 太郎"]),
      );
      localStorage.setItem("ky-photo:areas:member", '["kanagawa-yokohama"]');
    }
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
    // One to three pairs may go forward; three stay the default.
    expect(
      screen.getByRole("button", { name: "この2組で進む" }),
    ).toHaveProperty("disabled", false);
    fireEvent.click(rows[3]);
    expect(rows[3].textContent).toContain("優先3");
    // 重大性3の候補には「重大」の印。根拠の無い危険は点数なしで別に出る。
    expect(rows[0].textContent).toContain("重大");
    expect(rows[3].textContent).not.toContain("重大");
    const checks = screen.getByRole("region", { name: "現場で確かめること" });
    expect(checks.textContent).toContain(
      "写真に写っていない場所・作業は職長が確かめる",
    );
    expect(checks.textContent?.includes("足場の近くの電線との距離")).toBe(
      demo,
    );
    click("優先1を直す");
    expect(screen.getByRole("heading", { name: "3組" })).toBeTruthy();
    const first = screen.getByRole("group", { name: "優先 1" });
    expect(within(first).getByRole("heading", { name: "対策前" })).toBeTruthy();
    expect(
      within(first).getByRole("heading", { name: "対策をした場合" }),
    ).toBeTruthy();
    // 危険を書き換えると、点数・対策は未記入の「追加」になり、元の候補は選ばなかった側へ戻る。
    fireEvent.change(within(first).getByLabelText("危険"), {
      target: { value: "荷を落とす" },
    });
    const after = screen
      .getAllByRole("button")
      .filter((b) => b.classList.contains("pk-candidate"));
    expect(after).toHaveLength(7);
    expect(after[0].textContent).toContain("荷を落とす");
    expect(after[0].textContent).toContain("追加");
    expect(after[6].textContent).toContain(sampleHazards[0].hazard);
    expect(after[6].getAttribute("aria-pressed")).toBe("false");
    expect(within(first).getByLabelText("対策")).toHaveProperty("value", "");
    expect(
      within(first)
        .queryAllByRole("button", { pressed: true })
        .map((b) => b.textContent),
    ).toEqual([]);
    expect(first.querySelector("strong")?.textContent).toBe(
      "リスク点　未記入 → 未記入",
    );
    // 変更前の点数は表示だけ。対策の文だけ押せば戻る。
    expect(within(first).getAllByLabelText("変更前 3×3")[0].tagName).toBe(
      "SMALL",
    );
    click("前の対策に戻す　" + sampleHazards[0].measure);
    expect(within(first).getByLabelText("対策")).toHaveProperty(
      "value",
      sampleHazards[0].measure,
    );
    fireEvent.change(within(first).getByLabelText("対策"), {
      target: { value: "荷を低くする" },
    });
    const pick = (group: string, v: string) =>
      fireEvent.click(
        within(within(first).getByRole("group", { name: group })).getByRole(
          "button",
          { name: v },
        ),
      );
    pick("対策前の可能性", "1");
    pick("対策前の重大性", "3");
    pick("対策をした場合の可能性", "3");
    pick("対策をした場合の重大性", "3");
    expect(
      screen.getByRole("button", { name: "この3組で進む" }),
    ).toHaveProperty("disabled", true);
    pick("対策をした場合の可能性", "1");
    // 対策だけを直すと、対策をした場合の点数だけが未記入に戻る。
    fireEvent.change(within(first).getByLabelText("対策"), {
      target: { value: "荷を低くする。" },
    });
    expect(first.querySelector("strong")?.textContent).toBe(
      "リスク点　3 → 未記入",
    );
    fireEvent.change(within(first).getByLabelText("対策"), {
      target: { value: "荷を低くする" },
    });
    pick("対策をした場合の可能性", "1");
    pick("対策をした場合の重大性", "3");
    click("この3組で進む");
    // 確認画面に、今回の組と、選ばなかった重大な候補が出る。
    expect(
      within(screen.getByRole("list", { name: "今回の組" })).getAllByRole(
        "listitem",
      )[0].textContent,
    ).toContain("対策前 1×3 → 対策をした場合 1×3");
    const skippedBox = screen.getByRole("region", {
      name: "今回の組に選ばなかった重大な候補（対策はAIの案）",
    });
    expect(skippedBox.textContent).toContain(sampleHazards[1].hazard);
    expect(skippedBox.textContent).toContain(sampleHazards[0].hazard);
    expect(skippedBox.textContent).toContain("今日の作業に当たるかは職長が判断");
    const save = pro ? "同意して保存" : "記録を作る";
    expect(screen.getByRole("button", { name: save })).toHaveProperty(
      "disabled",
      true,
    );
    if (pro)
      expect(
        screen.getByText("顔写真とサインを含む記録をサーバーに3年保管します"),
      ).toBeTruthy();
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
    // The waiting signature shows its countdown and is taken on save.
    expect(document.querySelector(".pk-sign-wait")).toBeTruthy();
    // One tick per record before it is made.
    expect(screen.getByRole("button", { name: save })).toHaveProperty(
      "disabled",
      true,
    );
    expect(screen.getByLabelText("職長（確認者）")).toHaveProperty("value", "");
    expect(screen.getByLabelText("今日の行動目標")).toHaveProperty(
      "value",
      "荷を低くしよう ヨシ！",
    );
    fireEvent.click(
      screen.getByRole("checkbox", { name: "内容を確かめました" }),
    );
    expect(screen.getByRole("button", { name: save })).toHaveProperty(
      "disabled",
      false,
    );
    click(save);
    await screen.findByRole("heading", { name: "記録" });
    expect(screen.getByAltText("手書きサイン")).toBeTruthy();
    expect(screen.getAllByText("荷を低くする").length).toBeGreaterThan(0);
    expect(screen.getByText("合う型が見つかりません")).toBeTruthy();
    expect(
      screen.getByRole("region", {
        name: "今回の組に選ばなかった重大な候補（対策はAIの案）",
      }),
    ).toBeTruthy();
    expect(screen.getByText("荷を低くしよう ヨシ！")).toBeTruthy();
    expect(
      [...document.querySelectorAll(".pk-result .pk-mark")].map(
        (m) => m.textContent,
      ),
    ).toEqual(demo ? ["追加", "見本", "見本"] : ["追加", "AI", "AI"]);
    expect(
      screen.getByText("この記録の危険と対策は、職長が確かめて決定"),
    ).toBeTruthy();
    if (pro) {
      // A failed upload still shows the record and keeps a copy on the device.
      expect(
        screen.getByText("サーバーに保存できませんでした。この端末に残しました"),
      ).toBeTruthy();
      expect(putLocalPhoto).toHaveBeenCalledTimes(1);
      click("サーバーに保存し直す");
      await waitFor(() => expect(writes).toHaveLength(2));
      await waitFor(() =>
        expect(screen.queryByRole("button", { name: "サーバーに保存し直す" }))
          .toBeNull(),
      );
      expect(deleteLocalPhoto).toHaveBeenCalledWith(
        scope,
        expect.any(String),
      );
      expect(
        JSON.parse(localStorage.getItem("ky-photo:cloud-consent:member")!),
      ).toMatchObject({ version: "ky-photo-v1" });
      for (const [, init] of fetchMock.mock.calls.filter(
        ([u, i]) => u === "/api/ky/photo-records" && i?.method === "POST",
      ))
        expect(
          (init!.headers as Record<string, string>)["x-cloud-consent"],
        ).toBe("ky-photo-v1");
    }
    expect(screen.getAllByRole("button").map((b) => b.textContent)).toEqual([
      "PDF",
      "印刷",
      "KY用紙へ",
      "次のKY",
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
          hazard: "荷を落とす",
          measure: "荷を低くする",
          likelihood: 1,
          severity: 3,
          residualLikelihood: 1,
          residualSeverity: 3,
          origin: "added",
        },
        { ...sampleHazards[2], origin: "ai" },
        { ...sampleHazards[3], origin: "ai" },
      ],
      skipped: [sampleHazards[1], sampleHazards[0]].map(
        ({ hazard, measure }) => ({ hazard, measure }),
      ),
      leader: "見本 太郎",
      goal: "荷を低くしよう ヨシ！",
    };
    if (pro) {
      expect(writes).toHaveLength(2);
      expect(writes[1]).toEqual(writes[0]);
      expect(writes[1]).toMatchObject(expected);
    } else if (demo) {
      // The sample stores no names, faces or signatures anywhere.
      expect(putLocalPhoto).not.toHaveBeenCalled();
      expect(localStorage.getItem("ky-photo:names:sample")).toBeNull();
      expect(localStorage.getItem("ky-photo:leader:sample")).toBeNull();
      // Only the public same-type case lookup may go out.
      expect(
        fetchMock.mock.calls.filter(
          ([u]) => !u.startsWith("/api/ky/similar-case?"),
        ),
      ).toEqual([]);
    } else {
      expect(putLocalPhoto).toHaveBeenCalledTimes(1);
      expect(putLocalPhoto).toHaveBeenCalledWith(
        scope,
        expect.objectContaining(expected),
      );
    }
    click("KY用紙へ");
    expect(parseKyHandoffFromLocation("?source=photo-ky")).toMatchObject({
      workDate: jstDateTimeParts().date,
      participantNames: ["見本 太郎"],
      weather: null,
    });
    click("次のKY");
    expect(screen.getByRole("heading", { name: "写真と説明" })).toBeTruthy();
    expect(
      (screen.getByRole("textbox", { name: /防ぎたい危険/ }) as HTMLTextAreaElement)
        .value,
    ).toBe("");
  },
);
it("sends the photo on the labeled action and keeps the registered address on the device", async () => {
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
      name: "ぼかしを確認して送る",
    }) as HTMLButtonElement;
    expect(submit.disabled).toBe(false);
    fireEvent.change(screen.getByLabelText(/防ぎたい危険/), {
      target: { value: "荷運び" },
    });
    expect(screen.getByText("Google Geminiで処理します。")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "プライバシーポリシー" }).getAttribute("href"),
    ).toBe("/privacy");
    expect(
      fetchMock.mock.calls.some(([u]) => String(u).includes("photo-analyze")),
    ).toBe(false);
    fireEvent.click(submit);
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
    expect(localStorage.getItem("ky-photo:ai-consent:v1:test-member")).toBeNull();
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
    // Choosing a place closes the list.
    expect(screen.queryByLabelText("住所から登録")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /新宿区・天気 未確認/ }));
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
    // Unchanged input goes back to the candidates without a second paid call.
    click("候補へ進む");
    await screen.findByRole("heading", { name: "3組" });
    expect(
      mock.mock.calls.filter(([url]) => url === "/api/ky/photo-analyze"),
    ).toHaveLength(1);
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

function stubCanvas() {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    () =>
      ({
        fillRect: vi.fn(),
        beginPath: vi.fn(),
        moveTo: vi.fn(),
        lineTo: vi.fn(),
        stroke: vi.fn(),
      }) as unknown as CanvasRenderingContext2D,
  );
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue(
    "data:image/jpeg;base64,fixture",
  );
  HTMLElement.prototype.scrollIntoView = vi.fn();
  HTMLElement.prototype.setPointerCapture = vi.fn();
}
async function reachParticipants() {
  localStorage.setItem("ky-photo:areas:member", '["kanagawa-yokohama"]');
  localStorage.setItem("ky-photo:names:member", JSON.stringify(["山田"]));
  render(<PhotoKy cloud={false} pro={false} scope="member" />);
  fireEvent.change(screen.getByRole("textbox", { name: /防ぎたい危険/ }), {
    target: { value: "荷運び" },
  });
  click("危険を探す");
  await screen.findByRole("heading", { name: "3組" });
  click("この3組で進む");
}
function tick() {
  fireEvent.click(screen.getByRole("checkbox", { name: "内容を確かめました" }));
}
function sign() {
  const pad = screen.getByLabelText("手書きサイン欄");
  fireEvent.pointerDown(pad, { pointerId: 1 });
  fireEvent.pointerMove(pad, { pointerId: 1 });
  fireEvent.pointerUp(pad, { pointerId: 1 });
}

it("still shows the record and PDF when this device cannot save it", async () => {
  stubCanvas();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ work: "荷運び", hazards: sampleHazards })),
  );
  vi.mocked(putLocalPhoto).mockRejectedValue(new Error("quota"));
  await reachParticipants();
  click("山田");
  sign();
  tick();
  click("記録を作る");
  await screen.findByRole("heading", { name: "記録" });
  expect(
    screen.getByText("この端末に保存できませんでした。PDFで残してください"),
  ).toBeTruthy();
  expect(screen.getByRole("button", { name: "PDF" })).toBeTruthy();
});

it("shows one Japanese message on network failure, keeps the request id and refocuses the button", async () => {
  const replies = [
    () => Promise.reject(new TypeError("Failed to fetch")),
    async () => new Response("<html>", { status: 502 }),
    async () => Response.json({ work: "荷運び", hazards: sampleHazards }),
  ];
  const fetchMock = vi.fn((url: string, _init?: RequestInit) =>
    url === "/api/ky/photo-analyze"
      ? replies.shift()!()
      : Promise.resolve(Response.json({}, { status: 503 })),
  );
  vi.stubGlobal("fetch", fetchMock);
  HTMLElement.prototype.scrollIntoView = vi.fn();
  localStorage.setItem("ky-photo:areas:member", '["kanagawa-yokohama"]');
  render(<PhotoKy cloud={false} pro={false} scope="member" />);
  fireEvent.change(screen.getByRole("textbox", { name: /防ぎたい危険/ }), {
    target: { value: "荷運び" },
  });
  click("危険を探す");
  await screen.findByText(offlineMessage);
  const button = screen.getByRole("button", { name: "危険を探す" });
  await waitFor(() => expect(document.activeElement).toBe(button));
  expect(screen.queryByText(/Failed to fetch/)).toBeNull();
  click("危険を探す");
  await screen.findByText(offlineMessage);
  click("危険を探す");
  await screen.findByRole("heading", { name: "3組" });
  const calls = fetchMock.mock.calls.filter(
    ([url]) => url === "/api/ky/photo-analyze",
  ) as [string, RequestInit][];
  expect(calls).toHaveLength(3);
  const ids = calls.map(
    ([, init]) => (init.headers as Record<string, string>)["x-operation-id"],
  );
  expect(new Set(ids).size).toBe(1);
  expect(calls.every(([, init]) => init.signal instanceof AbortSignal)).toBe(
    true,
  );
  // The new step's heading takes focus.
  await waitFor(() =>
    expect(document.activeElement).toBe(
      screen.getByRole("heading", { name: "3組" }),
    ),
  );
});

it("restores an unfinished KY after reload and Back returns to the previous step", async () => {
  stubCanvas();
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({}, { status: 503 })));
  vi.mocked(getPhotoDraft).mockResolvedValue({
    savedAt: new Date().toISOString(),
    step: 3,
    areaId: "kanagawa-yokohama",
    placeLabel: "",
    date: "2026-12-05",
    weather: "未確認",
    description: "荷運び",
    photo: "",
    faces: undefined,
    work: "荷運び",
    hazards: sampleHazards,
    selected: [0, 1, 2],
    participants: [
      { name: "山田", kind: "sign", image: "data:image/jpeg;base64,x" },
    ],
    analysisKey: "\n荷運び",
  });
  localStorage.setItem(
    "ky-photo:names:member",
    JSON.stringify(["山田", "佐藤"]),
  );
  render(<PhotoKy cloud={false} pro={false} scope="member" />);
  await screen.findByRole("heading", { name: "参加者" });
  // Already-signed names are marked and moved to the end.
  const names = within(screen.getByRole("group", { name: "以前の名前" }))
    .getAllByRole("button")
    .map((b) => b.textContent);
  expect(names).toEqual(["佐藤", "山田✓"]);
  // Touching the pad without a name says what to do first.
  sign();
  expect(screen.getByRole("alert").textContent).toBe(
    "先に名前を選んでください",
  );
  window.dispatchEvent(new PopStateEvent("popstate", { state: { pkStep: 2 } }));
  await screen.findByRole("heading", { name: "3組" });
  window.dispatchEvent(new PopStateEvent("popstate", { state: { pkStep: 1 } }));
  await screen.findByRole("heading", { name: "写真と説明" });
  expect(screen.getByRole("button", { name: "候補へ進む" })).toBeTruthy();
});

it("lets Pro users decline cloud saving and keeps the record on this device only", async () => {
  stubCanvas();
  const fetchMock = vi.fn(async (url: string, _init?: RequestInit) =>
    url === "/api/ky/photo-analyze"
      ? Response.json({ work: "荷運び", hazards: sampleHazards })
      : Response.json({}, { status: 503 }),
  );
  vi.stubGlobal("fetch", fetchMock);
  localStorage.setItem("ky-photo:areas:member", '["kanagawa-yokohama"]');
  localStorage.setItem("ky-photo:names:member", JSON.stringify(["山田"]));
  render(<PhotoKy cloud pro scope="member" />);
  fireEvent.change(screen.getByRole("textbox", { name: /防ぎたい危険/ }), {
    target: { value: "荷運び" },
  });
  click("危険を探す");
  await screen.findByRole("heading", { name: "3組" });
  click("この3組で進む");
  click("山田");
  sign();
  tick();
  click("この端末だけに保存");
  await screen.findByRole("heading", { name: "記録" });
  expect(putLocalPhoto).toHaveBeenCalledTimes(1);
  expect(
    fetchMock.mock.calls.some(
      ([u, init]) => u === "/api/ky/photo-records" && init?.method === "POST",
    ),
  ).toBe(false);
  expect(localStorage.getItem("ky-photo:cloud-consent:member")).toBeNull();
});

it("shows a loading line while Pro places load", async () => {
  vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => {})));
  render(<PhotoKy scope="cloud-member" pro cloud />);
  expect(screen.getByRole("status").textContent).toBe("場所を読み込み中…");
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
    stubCanvas();
    const add = vi.fn();
    render(
      <ParticipantInput
        scope="timer"
        sample
        onAdd={add}
        onPending={vi.fn()}
      />,
    );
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

it("adds an own pair, goes on with one, and shows its mark and a same-type case", async () => {
  stubCanvas();
  const fetchMock = vi.fn(async (url: string) =>
    url === "/api/ky/photo-analyze"
      ? Response.json({ work: "足場の塗装", hazards: sampleHazards })
      : url.startsWith("/api/ky/similar-case?")
        ? Response.json({ case: { id: "2022-D-2", title: "2022年　足場で墜落" } })
        : Response.json({}, { status: 503 }),
  );
  vi.stubGlobal("fetch", fetchMock);
  localStorage.setItem("ky-photo:leader:member", "佐藤");
  await reachParticipants();
  click("戻る");
  await screen.findByRole("heading", { name: "3組" });
  click("＋自分で足す");
  const add = screen.getByRole("group", { name: "自分で足す" });
  expect(within(add).getByRole("button", { name: "足す" })).toHaveProperty(
    "disabled",
    true,
  );
  fireEvent.change(within(add).getByLabelText("危険"), {
    target: { value: "脚立から墜落する" },
  });
  fireEvent.change(within(add).getByLabelText("対策"), {
    target: { value: "二人で押さえて使う" },
  });
  fireEvent.click(within(add).getByRole("button", { name: "足す" }));
  const rows = screen
    .getAllByRole("button")
    .filter((b) => b.classList.contains("pk-candidate"));
  expect(rows).toHaveLength(7);
  expect(rows[6].textContent).toContain("追加");
  expect(rows[6].getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(rows[0]);
  fireEvent.click(rows[1]);
  click("この1組で進む");
  expect(screen.getByLabelText("職長（確認者）")).toHaveProperty(
    "value",
    "佐藤",
  );
  expect(screen.getByLabelText("今日の行動目標")).toHaveProperty(
    "value",
    "二人で押さえて使おう ヨシ！",
  );
  fireEvent.change(screen.getByLabelText("今日の行動目標"), {
    target: { value: "脚立は二人で ヨシ！" },
  });
  click("山田");
  sign();
  tick();
  click("記録を作る");
  await screen.findByRole("heading", { name: "記録" });
  expect(putLocalPhoto).toHaveBeenCalledWith(
    "member",
    expect.objectContaining({
      items: [
        {
          hazard: "脚立から墜落する",
          measure: "二人で押さえて使う",
          likelihood: 2,
          severity: 2,
          residualLikelihood: 1,
          residualSeverity: 2,
          origin: "added",
        },
      ],
      leader: "佐藤",
      goal: "脚立は二人で ヨシ！",
    }),
  );
  expect(document.querySelector(".pk-result .pk-mark")?.textContent).toBe(
    "追加",
  );
  const link = await screen.findByRole("link", { name: /同じ型の死亡例/ });
  expect(link.getAttribute("href")).toBe("/fatal-accidents/2022-D-2");
  const lookup = fetchMock.mock.calls.find(([u]) =>
    u.startsWith("/api/ky/similar-case?"),
  )![0];
  expect(new URL(lookup, "https://x.test").searchParams.get("type")).toBe(
    "墜落、転落",
  );
  expect(new URL(lookup, "https://x.test").searchParams.get("kw")).toBe(
    "足場,塗装,脚立",
  );
  expect(localStorage.getItem("ky-photo:leader:member")).toBe("佐藤");
});

it("hands the written description to the paper form when analysis is unavailable", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      url === "/api/ky/photo-analyze"
        ? Response.json(
            {
              error: {
                code: "DAILY_LIMIT_REACHED",
                message: "今日の無料1回はここまでです。",
              },
            },
            { status: 429 },
          )
        : Response.json({}, { status: 503 }),
    ),
  );
  HTMLElement.prototype.scrollIntoView = vi.fn();
  localStorage.setItem("ky-photo:areas:member", '["kanagawa-yokohama"]');
  render(<PhotoKy cloud={false} pro={false} scope="member" />);
  expect(screen.queryByRole("button", { name: "KY用紙で続ける" })).toBeNull();
  fireEvent.change(screen.getByRole("textbox", { name: /防ぎたい危険/ }), {
    target: { value: "足場の上で外壁を塗装する" },
  });
  click("危険を探す");
  await screen.findByText("今日の無料1回はここまでです。");
  router.push.mockClear();
  click("KY用紙で続ける");
  expect(router.push).toHaveBeenCalledWith("/ky/paper?source=photo-ky");
  expect(readKyHandoff("photo-ky")).toMatchObject({
    areaId: "kanagawa-yokohama",
    workDraft: "足場の上で外壁を塗装する",
  });
});

it("shows the leader, goal and decision line on a record reopened from the cloud", async () => {
  const cloudRecord = {
    id: "f77005d7-1132-498e-aa92-bcef40cd21ac",
    areaId: "kanagawa-yokohama",
    areaLabel: "神奈川県 横浜市",
    workDate: "2026-12-05",
    weather: "晴れ",
    work: "足場の塗装",
    photo: "",
    items: [{ ...sampleHazards[0], origin: "edited" }],
    participants: [{ name: "山田", kind: "sign", image: "https://x.test/s" }],
    createdAt: "2026-12-05T00:00:00.000Z",
    leader: "佐藤",
    goal: "手すりを付けよう ヨシ！",
  };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      url.startsWith("/api/ky/photo-records?offset=")
        ? Response.json({
            records: [
              {
                id: cloudRecord.id,
                work_date: "2026-12-05",
                area_label: "神奈川県 横浜市",
              },
            ],
            pdfOnly: false,
            nextOffset: null,
          })
        : url === "/api/ky/photo-records?id=" + cloudRecord.id
          ? Response.json({ pdfOnly: false, record: cloudRecord })
          : Response.json({}, { status: 503 }),
    ),
  );
  HTMLElement.prototype.scrollIntoView = vi.fn();
  localStorage.setItem("ky-photo:areas:member", '["kanagawa-yokohama"]');
  render(<PhotoKy cloud pro scope="member" />);
  click("記録");
  fireEvent.click(await screen.findByRole("button", { name: "開く" }));
  await screen.findByRole("heading", { name: "記録" });
  expect(screen.getByText(/職長 佐藤/)).toBeTruthy();
  expect(screen.getByText("手すりを付けよう ヨシ！")).toBeTruthy();
  expect(
    screen.getByText("この記録の危険と対策は、職長が確かめて決定"),
  ).toBeTruthy();
  expect(document.querySelector(".pk-result .pk-mark")?.textContent).toBe(
    "修正",
  );
});

it("offers the paper form without AI and warns where face blurring stops", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({}, { status: 503 })));
  HTMLElement.prototype.scrollIntoView = vi.fn();
  const first = render(<PhotoKy cloud={false} pro={false} scope={null} />);
  expect(
    screen.getByRole("link", { name: "AIを使わずKY用紙で書く" }).getAttribute(
      "href",
    ),
  ).toBe("/ky/paper");
  first.unmount();
  localStorage.setItem("ky-photo:areas:member", '["kanagawa-yokohama"]');
  render(<PhotoKy cloud={false} pro={false} scope="member" />);
  expect(
    screen.getByText(
      "顔が残ることがあります。氏名・車番はぼかしません。写る場合は説明だけで進められます",
    ),
  ).toBeTruthy();
  fireEvent.change(screen.getByRole("textbox", { name: /防ぎたい危険/ }), {
    target: { value: "外にも出せない説明" },
  });
  router.push.mockClear();
  click("AIを使わずKY用紙で書く");
  expect(router.push).toHaveBeenCalledWith("/ky/paper?source=photo-ky");
  expect(readKyHandoff("photo-ky")).toMatchObject({
    workDraft: "外にも出せない説明",
  });
  // AIには何も送らない。
  expect(
    vi
      .mocked(fetch)
      .mock.calls.filter(([u]) => String(u).includes("photo-analyze")),
  ).toEqual([]);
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
