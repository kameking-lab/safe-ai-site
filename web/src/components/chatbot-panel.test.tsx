import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it, expect, vi, afterEach } from "vitest";
import { act, render, screen, waitFor, fireEvent } from "@testing-library/react";
import { ChatbotPanel } from "./chatbot-panel";

vi.mock("next/navigation", () => ({
  useSearchParams: () => ({ get: () => null }),
}));

// jsdom は Element.scrollTo 未実装のため、自動スクロールが投げる例外を吸収する
Element.prototype.scrollTo = vi.fn();

afterEach(() => {
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

it('shows the Chihuahua before fetch resolves and shows idea together with the first text chunk',async()=>{
 let release!:(response:Response)=>void;let controller!:ReadableStreamDefaultController<Uint8Array>;
 const send=vi.fn(()=>new Promise<Response>(resolve=>{release=resolve;}));vi.stubGlobal('fetch',send);
 render(<ChatbotPanel initialQuestion="足場の手すりは？" />);
 fireEvent.click(screen.getByRole('button',{name:'送信'}));
 const thinking=screen.getByRole('status',{name:'回答を作成中'});
 expect(document.querySelectorAll('[aria-hidden="true"] > .ui-skel')).toHaveLength(3);
 expect(thinking.querySelector('img')?.getAttribute('src')).toBe('/mascot/chat-thinking.gif');
 expect(thinking.querySelector('source')?.getAttribute('media')).toBe('(prefers-reduced-motion: reduce)');
 await act(async()=>{release(new Response(new ReadableStream({start(c){controller=c;}}),{headers:{'Content-Type':'text/event-stream'}}));});
 expect(screen.getByRole('status',{name:'回答を作成中'})).toBeTruthy();
 await act(async()=>{controller.enqueue(new TextEncoder().encode('event: text\ndata: {"chunk":"確認します","provisional":true}\n\n'));});
 await waitFor(()=>expect(screen.queryByRole('status',{name:'回答を作成中'})).toBeNull());
 expect(screen.getByText('確認します')).toBeTruthy();
 expect(document.querySelectorAll('.ui-skel')).toHaveLength(0);
 expect(document.querySelector('[data-chatbot-live-region]')?.textContent).toBe('');
 expect(screen.getByRole('status',{name:'回答を表示中'}).getAttribute('data-chat-mascot')).toBe('idea');
 fireEvent.click(screen.getByRole('button',{name:'生成を停止'}));
 expect(document.querySelector('[data-chat-mascot]')).toBeNull();
 await act(async()=>controller.close());
});

it("空欄と長すぎる質問は入力欄に示し、送信しない", () => {
  const send = vi.fn();
  vi.stubGlobal("fetch", send);
  render(<ChatbotPanel />);
  const composer = screen.getByRole<HTMLTextAreaElement>("textbox", { name: "質問入力" });
  const submit = screen.getByRole("button", { name: "送信" });
  fireEvent.click(submit);
  expect(composer.classList.contains("ui-shake")).toBe(true);
  expect(composer.getAttribute("aria-invalid")).toBe("true");
  const longQuestion = "あ".repeat(4_001);
  fireEvent.change(composer, { target: { value: longQuestion } });
  fireEvent.click(submit);
  expect(composer.value).toBe(longQuestion);
  expect(composer.getAttribute("aria-invalid")).toBe("true");
  expect(screen.getByRole("alert").textContent).toContain("入力が長すぎます");
  expect(send).not.toHaveBeenCalled();
});

it.each([null, "accepted", "revoked"])("保存済みの同意=%sでも送信操作だけで一度送り、再表示しても確認しない", async (stored) => {
  if (stored) localStorage.setItem("anzen.chatbot-ai-consent.2026-11-10", stored);
  const send = vi.fn().mockImplementation(() => new Promise(() => {}));
  vi.stubGlobal("fetch", send);
  const first = render(<ChatbotPanel initialQuestion="足場の手すりは？" />);
  expect(send).not.toHaveBeenCalled();
  expect(screen.getByText(/AI利用時、文章はGoogle Geminiで処理します/)).toBeTruthy();
  expect(screen.getByRole("link", { name: "プライバシーの詳細" }).getAttribute("href")).toBe("/privacy#external-services");
  fireEvent.click(screen.getByRole("button", { name: "送信" }));
  await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
  expect(JSON.parse(send.mock.calls[0][1].body).privacyConfirmed).toBe(true);
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.queryByRole("checkbox")).toBeNull();
  expect(localStorage.length).toBe(0);
  first.unmount();
  render(<ChatbotPanel initialQuestion="換気は必要？" />);
  fireEvent.click(screen.getByRole("button", { name: "送信" }));
  await waitFor(() => expect(send).toHaveBeenCalledTimes(2));
  expect(screen.queryByRole("dialog")).toBeNull();
});

function submitExample(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
  fireEvent.click(screen.getByRole("button", { name: "送信" }));
}

describe("ChatbotPanel a11y", () => {
  it("puts an example in the composer and sends only the edited question", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<ChatbotPanel />);

    fireEvent.click(screen.getByRole("button", { name: "電気作業の資格は？" }));
    const composer = screen.getByRole("textbox", {
      name: "質問入力",
    }) as HTMLTextAreaElement;
    expect(composer.value).toBe("電気作業の資格は？");
    expect(document.activeElement).toBe(composer);
    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.change(composer, {
      target: { value: "低圧の電気作業に必要な資格は？" },
    });
    expect(composer.value).toBe("低圧の電気作業に必要な資格は？");
    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "送信" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const request = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)) as {
      message?: string;
    };
    expect(request.message).toBe("低圧の電気作業に必要な資格は？");
  });

  it("reduced motionでは会話の自動スクロールを滑らかに動かさない", async () => {
    const scrollToMock = vi.mocked(Element.prototype.scrollTo);
    scrollToMock.mockClear();
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockReturnValue({
        matches: true,
        media: "(prefers-reduced-motion: reduce)",
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      } satisfies MediaQueryList),
    );
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(() => new Promise(() => {})),
    );
    render(<ChatbotPanel />);

    submitExample("フォークリフトの資格は？");

    await waitFor(() => {
      expect(scrollToMock).toHaveBeenCalledWith(
        expect.objectContaining({ behavior: "auto" }),
      );
    });
  });

  it("ストリーミング断片は読み上げず、完了通知用statusだけを保つ", async () => {
    // /api/chatbot/stream を解決させず isSending=true のまま保持し、
    // ストリーミング中プレースホルダの状態を固定して検証する。
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(() => new Promise(() => {})),
    );
    render(<ChatbotPanel />);

    submitExample("足場の手すりは？");

    await waitFor(() => {
      expect(
        screen
          .getByRole("region", { name: "安衛法AIとの会話" })
          .getAttribute("aria-busy"),
      ).toBe("true");
    });
    expect(
      document.querySelector('[data-chatbot-answer] [aria-live="polite"]'),
    ).toBeNull();
    expect(document.querySelectorAll('[aria-live="polite"]')).toHaveLength(1);
    expect(
      document.querySelector("[data-chatbot-live-region]")?.textContent,
    ).toBe("");
  });

  it("送信失敗時のエラー表示はrole=alertでスクリーンリーダーに通知される", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error("network down"));
    vi.stubGlobal("fetch", fetchMock);
    render(<ChatbotPanel />);

    submitExample("足場の手すりは？");

    await waitFor(() => {
      const alert = screen.getByRole("alert");
      expect(alert.textContent).toContain("自動再送はしていません");
      expect(alert.textContent).toContain("再試行");
      expect(alert.closest('[data-chatbot-history]')).not.toBeNull();
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/chatbot/stream");
  });

  it("既存回答の完了通知は次の送信中や失敗時に消えず再通知を誘発しない", async () => {
    let rejectSecondRequest: ((reason?: unknown) => void) | undefined;
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        chatbotStream({
          answer: "結論\nフォークリフトの資格は最大荷重で分かれます。",
          substantiveAnswer: "フォークリフトの資格は最大荷重で分かれます。",
          assumptions: [],
          conditions: ["最大荷重"],
          citations: [],
          clarificationQuestion: null,
          quickReplies: [],
          sources: [],
          source_type: "rag",
          requiresHumanReview: true,
        }),
      )
      .mockImplementationOnce(
        () =>
          new Promise<Response>((_resolve, reject) => {
            rejectSecondRequest = reject;
          }),
      );
    vi.stubGlobal("fetch", fetchMock);
    render(<ChatbotPanel />);

    submitExample("フォークリフトの資格は？");
    await screen.findByText("フォークリフトの資格は最大荷重で分かれます。");

    const liveRegion = document.querySelector("[data-chatbot-live-region]");
    expect(liveRegion?.textContent).toBe("安衛法AIの回答 1 を表示しました。");

    fireEvent.change(screen.getByLabelText("質問入力"), {
      target: { value: "例外は？" },
    });
    fireEvent.click(screen.getByRole("button", { name: "送信" }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(
        screen
          .getByRole("region", { name: "安衛法AIとの会話" })
          .getAttribute("aria-busy"),
      ).toBe("true");
    });
    expect(liveRegion?.textContent).toBe("安衛法AIの回答 1 を表示しました。");

    rejectSecondRequest?.(new Error("network down"));
    await screen.findByRole("alert");
    expect(liveRegion?.textContent).toBe("安衛法AIの回答 1 を表示しました。");
  });

  it("PF-031 停止後は状態と明示再試行を示し、自動JSON再POSTしない", async () => {
    const fetchMock = vi.fn().mockImplementation(
      (_url: string, init?: RequestInit) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(new DOMException("aborted", "AbortError"));
          });
        }),
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<ChatbotPanel />);

    submitExample("足場の手すりは？");
    fireEvent.click(await screen.findByRole("button", { name: "生成を停止" }));

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("応答を停止しました");
    expect(alert.textContent).toContain("再試行");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/chatbot/stream");
  });
});

function chatbotStream(payload: Record<string, unknown>) {
  const answer = String(payload.answer ?? "");
  return new Response(
    `event: text\ndata: ${JSON.stringify({ chunk: answer })}\n\n` +
      `event: meta\ndata: ${JSON.stringify(payload)}\n\n`,
    { headers: { "content-type": "text/event-stream" } },
  );
}

describe("ChatbotPanel 暫定本文と引用検証", () => {
  function controlledStream() {
    let controller!: ReadableStreamDefaultController<Uint8Array>;
    const body = new ReadableStream<Uint8Array>({ start(value) { controller = value; } });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(body, { headers: { "content-type": "text/event-stream" } })));
    return {
      send(event: string, data: unknown) { controller.enqueue(new TextEncoder().encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)); },
      bytes(value: Uint8Array) { controller.enqueue(value); },
      fail(error: Error) { controller.error(error); },
      close() { controller.close(); },
    };
  }

  it("完了前に本文を表示し、検証後に誤引用と暫定表示を置き換える", async () => {
    const stream = controlledStream();
    render(<ChatbotPanel />);
    submitExample("足場の手すりは？");
    await act(async () => { stream.send("text", { chunk: "**安衛則第99999条**という暫定の引用です。", provisional: true }); });
    expect(screen.getByText("生成中・引用は未確認です")).toBeTruthy();
    const provisional = screen.getByText("安衛則第99999条");
    expect(provisional.tagName).toBe("STRONG");
    expect(provisional.parentElement?.textContent).toBe("安衛則第99999条という暫定の引用です。");
    expect(screen.queryByText(/確認に使える出典/)).toBeNull();
    expect(screen.getByRole("region", { name: "安衛法AIとの会話" }).getAttribute("aria-busy")).toBe("true");
    await act(async () => {
      stream.send("meta", {
        answer: "収録した条文の案内へ切り替えました。", substantiveAnswer: "収録した条文の案内へ切り替えました。",
        sources: [], citations: [], source_type: "rag", confidence: "low",
        scopeWarnings: ["引用の根拠を確認できませんでした。"],
      });
      stream.close();
    });
    expect(screen.queryByText("安衛則第99999条")).toBeNull();
    expect(screen.queryByText("生成中・引用は未確認です")).toBeNull();
    expect(screen.getByText("収録した条文の案内へ切り替えました。")).toBeTruthy();
    expect(screen.getByText("引用の根拠を確認できませんでした。")).toBeTruthy();
  });

  it.each(["eof", "error"])("最終metaなしの%sでは暫定本文を残さない", async (ending) => {
    const stream = controlledStream();
    render(<ChatbotPanel />);
    submitExample("足場の手すりは？");
    await act(async () => { stream.send("text", { chunk: "未検証の生成本文です。", provisional: true }); });
    expect(screen.getByText("未検証の生成本文です。")).toBeTruthy();
    await act(async () => {
      if (ending === "error") stream.send("error", { message: "失敗", retryable: true });
      stream.close();
    });
    expect(screen.queryByText("未検証の生成本文です。")).toBeNull();
    expect(screen.getByRole("alert").textContent).toContain("回答を取得できませんでした");
    expect(screen.getByRole("button", { name: "再試行" })).toBeTruthy();
  });

  it("長い回答の逐次追加・確定で末尾へ移動せず、回答文頭に一度だけ合わせる", async () => {
    const stream = controlledStream();
    const scroll = vi.mocked(Element.prototype.scrollTo);
    scroll.mockClear();
    const bounds = vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      return { top: this.hasAttribute("data-chatbot-answer") ? 360 : 100, height: 400 } as DOMRect;
    });
    try {
      render(<ChatbotPanel />);
      submitExample("足場の手すりは？");
      await waitFor(() => expect(scroll).toHaveBeenCalledTimes(1));
      expect(scroll).toHaveBeenLastCalledWith({ top: 260, behavior: "auto" });
      for (const chunk of ["回答の文頭です。", "確認する内容です。\n".repeat(100)]) {
        await act(async () => { stream.send("text", { chunk, provisional: true }); });
      }
      expect(screen.getByText(/回答の文頭です。/)).toBeTruthy();
      expect(scroll).toHaveBeenCalledTimes(1);
      await act(async () => {
        stream.send("meta", { answer: "確定回答の文頭です。\n" + "確認する内容です。\n".repeat(100), sources: [], citations: [] });
        stream.close();
      });
      expect(screen.getByText(/確定回答の文頭です。/)).toBeTruthy();
      expect(scroll).toHaveBeenCalledTimes(1);
    } finally {
      bounds.mockRestore();
    }
  });

  it("日本語とフレーム境界が1バイトずつ届いても暫定表示を確定本文へ置換する", async () => {
    const stream = controlledStream();
    render(<ChatbotPanel />);
    submitExample("足場の手すりは？");
    const frames = `event: text\ndata: ${JSON.stringify({ chunk: "未確認の引用です。", provisional: true })}\n\n`
      + `event: meta\ndata: ${JSON.stringify({ answer: "確認した回答です。", sources: [], citations: [] })}\n\n`;
    await act(async () => {
      for (const byte of new TextEncoder().encode(frames)) stream.bytes(Uint8Array.of(byte));
      stream.close();
    });
    expect(screen.getByText("確認した回答です。")).toBeTruthy();
    expect(screen.queryByText("未確認の引用です。")).toBeNull();
  });

  it.each(["disconnect", "stop"])("本文受信後の%sでも未確認本文を消して再試行を案内する", async (ending) => {
    const stream = controlledStream();
    render(<ChatbotPanel />);
    submitExample("足場の手すりは？");
    await act(async () => { stream.send("text", { chunk: "残してはいけない途中の回答です。", provisional: true }); });
    expect(screen.getByText("残してはいけない途中の回答です。")).toBeTruthy();
    await act(async () => {
      if (ending === "stop") fireEvent.click(screen.getByRole("button", { name: "生成を停止" }));
      stream.fail(ending === "stop" ? new DOMException("Aborted", "AbortError") : new Error("Disconnected"));
    });
    expect(screen.queryByText("残してはいけない途中の回答です。")).toBeNull();
    expect(screen.getByRole("alert").textContent).toContain(ending === "stop" ? "応答を停止しました" : "回答を取得できませんでした");
    expect(screen.getByRole("button", { name: "再試行" })).toBeTruthy();
  });
});

describe("ChatbotPanel AI safety boundary", () => {
  it("never places a user question into downstream URL query parameters", () => {
    const source = readFileSync(
      resolve(process.cwd(), "src/components/chatbot-panel.tsx"),
      "utf8",
    );

    expect(source).not.toContain("/ky/paper?q=");
    expect(source).not.toContain("/chemical-ra?name=${encodeURIComponent");
    expect(source).not.toContain("/laws?q=${encodeURIComponent");
  });

  it("starts a one-shot in-memory handoff without requiring re-entry or persisting it", async () => {
    const question = "足場の手すり高さは？";
    const consumed = vi.fn();
    const fetchMock = vi.fn().mockImplementation(() => new Promise(() => {}));
    vi.stubGlobal("fetch", fetchMock);

    render(
      <ChatbotPanel
        initialQuestion={question}
        onInitialQuestionConsumed={consumed}
      />,
    );

    await waitFor(() => expect(consumed).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole("button", {name:"送信"}));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(
      (screen.getByLabelText("質問入力") as HTMLTextAreaElement).value,
    ).toBe("");
    expect(String(fetchMock.mock.calls[0]?.[1]?.body)).toContain(question);
    expect(window.location.href).not.toContain(encodeURIComponent(question));
    expect(JSON.stringify(window.localStorage)).not.toContain(question);
    expect(JSON.stringify(window.sessionStorage)).not.toContain(question);
  });

  it("新しい相談で入力・安全通知・進行中履歴をリセットする", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<ChatbotPanel />);

    const input = screen.getByLabelText("質問入力");
    fireEvent.change(input, { target: { value: "worker@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "送信" }));
    expect(
      (await screen.findByRole("alert")).getAttribute("data-safety-kind"),
    ).toBe("privacy");

    expect(screen.getByRole("alert").closest('[data-chatbot-history]')).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "新しい相談" }));
    expect((input as HTMLTextAreaElement).value).toBe("");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("生成中に新しい相談へ切り替えてもcomposerを直ちに再利用できる", async () => {
    const fetchMock = vi.fn().mockImplementation(
      (_url: string, init?: RequestInit) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(new DOMException("aborted", "AbortError"));
          });
        }),
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<ChatbotPanel />);

    submitExample("足場の手すりは？");
    await waitFor(() => {
      expect(
        screen
          .getByRole("region", { name: "安衛法AIとの会話" })
          .getAttribute("aria-busy"),
      ).toBe("true");
    });

    fireEvent.click(screen.getByRole("button", { name: "新しい相談" }));

    const input = screen.getByLabelText("質問入力") as HTMLTextAreaElement;
    expect(input.disabled).toBe(false);
    expect(screen.getByRole("button", { name: "送信" })).toBeDefined();
    expect(screen.queryByRole("button", { name: "生成を停止" })).toBeNull();
    expect(
      screen
        .getByRole("region", { name: "安衛法AIとの会話" })
        .getAttribute("aria-busy"),
    ).toBe("false");
  });

  it.each([
    ["山田 太郎の住所は東京都新宿区西新宿2丁目8番1号", "privacy"],
    ["会社名: 株式会社安全工業", "privacy"],
    ["サトウタロウがフォークリフトを運転します。資格は？", "privacy"],
    ["私、腰が痛くて薬を飲みました。高所作業はできますか？", "privacy"],
    ["新宿区西新宿2-8-1の現場です", "privacy"],
  ])("does not send or persist blocked input: %s", async (input, kind) => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<ChatbotPanel />);

    fireEvent.change(screen.getByLabelText("質問入力"), {
      target: { value: input },
    });
    fireEvent.click(screen.getByRole("button", { name: "送信" }));

    const alert = await screen.findByRole("alert");
    expect(alert.getAttribute("data-safety-kind")).toBe(kind);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByText(input)).toBeNull();
    for (let index = 0; index < localStorage.length; index += 1) {
      expect(localStorage.getItem(localStorage.key(index)!)).not.toContain(
        input,
      );
    }
  });

  it("生成quick replyの中黒を個人名扱いせず、promptと9-key contextで次の回答まで送る", async () => {
    const expectedContext = {
      topicDomain: "electrical",
      workAction: "tester-measurement",
      equipment: "電気設備",
      voltageClass: "低圧",
      energizedState: "energized",
      roleType: "worker",
      qualificationType: "special-education",
      workDate: "2026-08-09",
      confirmedChoices: ["配線・充電部を扱う"],
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        chatbotStream({
          answer:
            "見るだけか、盤内測定か、配線・充電部を扱うかで必要条件が変わります。",
          directAnswer:
            "見るだけか、盤内測定か、配線・充電部を扱うかで必要条件が変わります。",
          assumptions: [],
          importantConditions: ["作業行為", "電圧", "充電状態"],
          citations: [],
          clarificationQuestion: "実際の作業はどれですか？",
          quickReplies: [
            {
              label: "配線・充電部を扱う",
              prompt: "配線・充電部を扱う",
            },
          ],
          context: expectedContext,
          sources: [],
          source_type: "rag",
          confidence: "medium",
          requiresHumanReview: true,
        }),
      )
      .mockResolvedValueOnce(
        chatbotStream({
          answer:
            "配線や充電部を扱う場合は、電気工事士免状と電気取扱業務の特別教育を別々に確認します。",
          directAnswer:
            "配線や充電部を扱う場合は、電気工事士免状と電気取扱業務の特別教育を別々に確認します。",
          assumptions: ["直前の電気作業を引き継いでいます"],
          importantConditions: ["低圧", "充電中"],
          citations: [],
          clarificationQuestion: null,
          quickReplies: [],
          context: expectedContext,
          sources: [],
          source_type: "rag",
          confidence: "medium",
          requiresHumanReview: true,
        }),
      );
    vi.stubGlobal("fetch", fetchMock);
    render(<ChatbotPanel />);

    submitExample("電気作業の資格は？");
    await screen.findByText(/見るだけか、盤内測定か/);

    fireEvent.click(
      screen.getByRole("button", { name: "配線・充電部を扱う" }),
    );

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    await screen.findByText(/電気工事士免状と電気取扱業務の特別教育/);
    const nextBody = JSON.parse(
      String(fetchMock.mock.calls[1]?.[1]?.body ?? "{}"),
    ) as {
      message?: string;
      context?: Record<string, unknown>;
      privacyConfirmed?: boolean;
    };
    expect(nextBody.message).toBe("配線・充電部を扱う");
    expect(nextBody.context).toEqual(expectedContext);
    expect(Object.keys(nextBody.context ?? {}).sort()).toEqual(
      Object.keys(expectedContext).sort(),
    );
    expect(nextBody.privacyConfirmed).toBe(true);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("server-only safety block removes the user turn and never persists or analyses raw text", async () => {
    const input = "匿名化済みの一般的な足場点検について";
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ error: "安全確認で送信を停止しました。" }),
        {
          status: 422,
          headers: { "content-type": "application/json" },
        },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<ChatbotPanel />);

    fireEvent.change(screen.getByLabelText("質問入力"), {
      target: { value: input },
    });
    fireEvent.click(screen.getByRole("button", { name: "送信" }));

    expect((await screen.findByRole("alert")).textContent).toContain(
      "安全確認",
    );
    await waitFor(() => expect(screen.queryByText(input)).toBeNull());
    for (let index = 0; index < localStorage.length; index += 1) {
      expect(localStorage.getItem(localStorage.key(index)!)).not.toContain(
        input,
      );
    }
  });

  it("removes both legacy raw-chat storage keys on open and never serializes them into a new request", async () => {
    localStorage.setItem(
      "chatbot_history_v2",
      JSON.stringify([
        { messages: [{ role: "user", content: "worker@example.com" }] },
      ]),
    );
    localStorage.setItem(
      "anzen_chatbot_active_session_v1",
      JSON.stringify({
        version: 2,
        updatedAt: 1,
        messages: [
          { id: "legacy", role: "user", content: "旧質問の生テキスト" },
        ],
      }),
    );
    const fetchMock = vi.fn().mockImplementation(() => new Promise(() => {}));
    vi.stubGlobal("fetch", fetchMock);
    render(<ChatbotPanel />);

    await waitFor(() => {
      expect(localStorage.getItem("chatbot_history_v2")).toBeNull();
      expect(
        localStorage.getItem("anzen_chatbot_active_session_v1"),
      ).toBeNull();
    });
    expect(screen.queryByLabelText("保存した会話を開く")).toBeNull();

    fireEvent.change(screen.getByLabelText("質問入力"), {
      target: { value: "足場の点検方法は？" },
    });
    fireEvent.click(screen.getByRole("button", { name: "送信" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const body = String(fetchMock.mock.calls[0]?.[1]?.body ?? "");
    expect(body).not.toContain("worker@example.com");
    expect(body).not.toContain("旧質問の生テキスト");
    expect(body).toContain("足場の点検方法は？");
    expect(body).toContain('"privacyConfirmed":true');
    expect(localStorage.length).toBe(0);
    expect(localStorage.getItem("anzen.chatbot-ai-consent.2026-11-10")).toBeNull();
  });
});

describe("ChatbotPanel conversation UI", () => {
  it("空状態は質問例3件以下で、compactなcomposerを最初から表示する", () => {
    render(<ChatbotPanel />);

    expect(
      document.querySelectorAll("[data-chatbot-question-chip]"),
    ).toHaveLength(3);
    expect(document.querySelector("[data-chatbot-composer]")).not.toBeNull();
    expect(
      document.querySelector("[data-chatbot-composer]")?.className,
    ).not.toContain("sticky");
    expect(
      document.querySelector("[data-chatbot-composer]")?.className,
    ).not.toContain("bottom-0");
    expect(
      document.querySelector("[data-chatbot-composer]")?.className,
    ).toContain("shrink-0");
    expect(screen.getByLabelText("質問入力").getAttribute("rows")).toBe("1");
    const privacyHint = document.getElementById("chatbot-input-hint");
    expect(privacyHint).toBeNull();
    expect(
      document.querySelectorAll("[data-ui-box]").length,
    ).toBeLessThanOrEqual(1);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("Enterで送信し、Shift+Enterは改行として残す", async () => {
    const fetchMock = vi.fn().mockImplementation(() => new Promise(() => {}));
    vi.stubGlobal("fetch", fetchMock);
    render(<ChatbotPanel />);
    const input = screen.getByLabelText("質問入力");

    fireEvent.change(input, { target: { value: "足場の点検方法は？" } });
    fireEvent.keyDown(input, { key: "Enter", shiftKey: true });
    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.keyDown(input, { key: "Enter", shiftKey: false });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
  });

  it("同じ質問の二重requestを同期的に防ぐ", async () => {
    const fetchMock = vi.fn().mockImplementation(() => new Promise(() => {}));
    vi.stubGlobal("fetch", fetchMock);
    render(<ChatbotPanel />);
    const input = screen.getByLabelText("質問入力");
    fireEvent.change(input, { target: { value: "足場の点検方法は？" } });
    const send = screen.getByRole("button", { name: "送信" });

    fireEvent.click(send);
    fireEvent.click(send);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
  });

  it("広い資格質問もAPIへ送り、回答の後に確認1件とchip最大3件を示す", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      chatbotStream({
        answer:
          "結論\nフォークリフトの運転資格は最大荷重で区分が変わります。\n\n条件\n・最大荷重\n\n次の質問\n最大荷重はどれですか？",
        substantiveAnswer:
          "フォークリフトの運転資格は最大荷重で区分が変わります。最大荷重1トン以上は技能講習、1トン未満は特別教育が主要な分岐です。",
        assumptions: [],
        conditions: ["最大荷重", "運転する場所と作業内容"],
        citations: [],
        clarificationQuestion: "最大荷重はどれですか？",
        quickReplies: [
          { label: "1トン未満", prompt: "最大荷重1トン未満" },
          { label: "1トン以上", prompt: "最大荷重1トン以上" },
          { label: "分からない", prompt: "最大荷重は不明" },
        ],
        sources: [],
        source_type: "rag",
        confidence: "low",
        requiresHumanReview: true,
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<ChatbotPanel />);

    submitExample("フォークリフトの資格は？");

    await screen.findByText(/最大荷重1トン以上は技能講習/);
    expect(screen.getAllByText("最大荷重はどれですか？")).toHaveLength(1);
    const liveRegion = document.querySelector("[data-chatbot-live-region]");
    expect(liveRegion?.getAttribute("aria-live")).toBe("polite");
    expect(liveRegion?.getAttribute("aria-atomic")).toBe("true");
    expect(liveRegion?.textContent).toBe("安衛法AIの回答 1 を表示しました。");
    expect(
      screen.getAllByRole("button", { name: /1トン|分からない/ }),
    ).toHaveLength(3);
    expect(
      document.querySelectorAll("[data-chatbot-answer-actions]"),
    ).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("新契約のdirectAnswerとimportantConditionsを旧表示本文より優先する", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      chatbotStream({
        answer: "結論\n旧表示だけの回答です。",
        substantiveAnswer: "旧フィールドの回答です。",
        directAnswer:
          "見るだけの点検なら、それだけで一律の国家資格が必要とは限りません。",
        assumptions: [],
        conditions: ["旧条件"],
        importantConditions: ["盤を開けるか", "充電部へ近づくか"],
        citations: [],
        clarificationQuestion: "実際に盤を開けますか？",
        quickReplies: [
          { label: "見るだけ", prompt: "見るだけ" },
          { label: "盤を開けて測定", prompt: "盤を開けて測定" },
        ],
        sources: [],
        source_type: "rag",
        confidence: "medium",
        requiresHumanReview: true,
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<ChatbotPanel />);

    submitExample("電気作業の資格は？");

    await screen.findByText(/見るだけの点検なら/);
    expect(screen.queryByText("旧フィールドの回答です。")).toBeNull();
    expect(screen.queryByText("旧条件")).toBeNull();
    expect(screen.getByText("盤を開けるか")).toBeDefined();
    expect(screen.getByText("充電部へ近づくか")).toBeDefined();
    expect(screen.queryByRole("heading", { name: "結論" })).toBeNull();
    for (const chip of document.querySelectorAll("[data-chatbot-quick-reply]")) {
      expect(chip.className).toContain("min-h-11");
      expect(chip.className).toContain("max-w-full");
      expect(chip.className).toContain("whitespace-normal");
    }
    fireEvent.click(screen.getByRole("button", { name: "合っている" }));
    expect(screen.getByText("ありがとうございます。")).toBeDefined();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([false, true])("構造化=%s の回答は太字を強調し、閉じていない記号を残す", async (structured) => {
    const answer = "必要です。\n\n・**例外規定**：臨時の業務\n・**閉じていない記号";
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        chatbotStream({
          answer,
          directAnswer: structured ? answer : undefined,
          citations: [],
          sources: [],
          source_type: "rag",
          confidence: "medium",
          requiresHumanReview: true,
        }),
      ),
    );
    render(<ChatbotPanel />);

    submitExample("電気作業の資格は？");

    const bold = await screen.findByText("例外規定");
    expect(bold.tagName).toBe("STRONG");
    expect(bold.closest("p")?.textContent).toContain("・例外規定：臨時の業務");
    expect(bold.closest("p")?.textContent).toContain("・**閉じていない記号");
  });

  it("回答フィードバックは外部送信せず、違うで文脈を保ってcomposerへ戻す", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        chatbotStream({
          answer: "結論\n電気点検は行為と充電状態で必要条件が変わります。",
          directAnswer:
            "電気点検は行為と充電状態で必要条件が変わります。",
          assumptions: [],
          importantConditions: ["盤を開けるか", "充電中か"],
          citations: [],
          clarificationQuestion: "盤を開けますか？",
          quickReplies: [
            { label: "見るだけ", prompt: "見るだけ" },
            { label: "盤を開ける", prompt: "盤を開ける" },
          ],
          context: {
            topicDomain: "electrical",
            workAction: "start-of-work-inspection",
            workType: "電気作業",
            equipment: "電気設備",
            load: "最大荷重1.5t",
            role: "作業主任者",
            targetDate: "2026-08-09",
            confirmedChoices: ["山田太郎"],
          } as never,
          sources: [],
          source_type: "rag",
          confidence: "medium",
          requiresHumanReview: true,
        }),
      )
      .mockImplementationOnce(() => new Promise(() => {}));
    vi.stubGlobal("fetch", fetchMock);
    render(<ChatbotPanel />);

    submitExample("電気作業の資格は？");
    await screen.findByText(/電気点検は行為と充電状態/);

    const composer = screen.getByLabelText("質問入力");
    expect(
      document.querySelectorAll("[data-chatbot-quick-reply]"),
    ).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "違う" }));
    expect(
      screen.getByText("知りたい点をもう少し教えてください"),
    ).toBeDefined();
    await waitFor(() => expect(document.activeElement).toBe(composer));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(
      document.querySelectorAll("[data-chatbot-quick-reply]"),
    ).toHaveLength(0);
    expect(screen.queryByText("酸欠")).toBeNull();
    expect(screen.queryByText("有機溶剤")).toBeNull();

    fireEvent.change(composer, { target: { value: "盤を開けて測る" } });
    fireEvent.click(screen.getByRole("button", { name: "送信" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    const nextBody = JSON.parse(
      String(fetchMock.mock.calls[1]?.[1]?.body ?? "{}"),
    ) as Record<string, unknown>;
    // 2026-11-09: 追加質問は同じチャットの直前のやり取りを送り、話題に沿って答えさせる。
    expect(Array.isArray(nextBody.history)).toBe(true);
    expect((nextBody.history as Array<{ role: string }>).some((turn) => turn.role === "user")).toBe(true);
    expect(nextBody.context).toEqual({
      topicDomain: "electrical",
      workAction: "start-of-work-inspection",
      equipment: "電気設備",
      roleType: "work-supervisor",
      qualificationType: "work-supervisor",
      workDate: "2026-08-09",
      confirmedChoices: ["最大荷重1.5t"],
    });
    expect(JSON.stringify(nextBody)).not.toContain("山田太郎");
  });

  it("範囲警告は回答後にだけ表示し、通常時の常設警告にしない", async () => {
    const warning =
      "指定条文を検証済み収録正本から一意に特定できないため、公式原文で条件を確認してください。";
    const fetchMock = vi.fn().mockResolvedValue(
      chatbotStream({
        answer:
          "結論\n確認済み資料の範囲では一般的な条件まで説明できます。［1］",
        substantiveAnswer:
          "確認済み資料の範囲では一般的な条件まで説明できます。［1］",
        assumptions: [],
        conditions: ["対象設備の種類"],
        citations: [],
        clarificationQuestion: null,
        quickReplies: [],
        scopeWarnings: [warning],
        sources: [
          {
            law: "労働安全衛生規則（安衛則）",
            article: "第563条",
            text: "高さ二メートル以上の作業場所に関する規定。",
            snippet: "高さ二メートル以上の作業場所",
            url: "https://laws.e-gov.go.jp/law/347M50002000032",
          },
        ],
        source_type: "rag",
        confidence: "low",
        requiresHumanReview: true,
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<ChatbotPanel />);

    expect(document.querySelector("[data-chatbot-scope-warning]")).toBeNull();
    fireEvent.change(screen.getByLabelText("質問入力"), {
      target: { value: "収録外かもしれない設備の条件は？" },
    });
    fireEvent.click(screen.getByRole("button", { name: "送信" }));

    await screen.findByText(warning);
    const answer = document.querySelector("[data-chatbot-answer]");
    const conclusionIndex = answer?.textContent?.indexOf(
      "確認済み資料の範囲では一般的な条件まで説明できます。",
    );
    const warningIndex = answer?.textContent?.indexOf(warning);
    const sourceIndex = answer?.textContent?.indexOf("根拠 1件");
    expect(conclusionIndex).toBeGreaterThanOrEqual(0);
    expect(warningIndex).toBeGreaterThan(conclusionIndex ?? -1);
    expect(sourceIndex).toBeGreaterThan(warningIndex ?? -1);
    expect(screen.getByRole("note", { name: "確認が必要" })).toBeDefined();
  });

  it("会話開始後もpanelを親高に収め、履歴とcomposerを重ねない", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(() => new Promise(() => {})),
    );
    render(<ChatbotPanel />);

    submitExample("足場の手すりは？");

    await waitFor(() => {
      const panel = document.querySelector(
        '[data-chatbot-panel-state="conversation"]',
      );
      expect(panel?.className).toContain("min-h-0");
      expect(panel?.className).toContain("flex-1");
      expect(panel?.className).toContain("overflow-hidden");
    });
    const history = document.querySelector("[data-chatbot-history]");
    expect(history?.className).toContain("min-h-0");
    expect(history?.className).toContain("flex-1");
    expect(history?.className).toContain("overflow-y-auto");
    expect(history?.getAttribute("role")).toBe("log");
    expect(history?.getAttribute("aria-live")).toBe("off");
    const composer = document.querySelector("[data-chatbot-composer]");
    expect(composer?.className).toContain("shrink-0");
    expect(composer?.className).not.toContain("sticky");
    expect(composer?.parentElement).toBe(history?.parentElement);
  });

  it("電気作業のfollow-upは直前のやり取りと構造化contextを引き継ぐ", async () => {
    const firstAnswer =
      "結論\n電気作業の資格・教育は作業内容で変わります。\n\n条件\n・配線工事\n・充電部付近の作業\n・設備操作\n\n次の質問\n実際の作業はどれに近いですか？";
    const secondAnswer =
      "結論\n作業主任者は、電気作業全般に共通して選任するものではありません。\n\n条件\n・規則で指定された特定作業か\n\n次の質問\n実際の電気作業はどれに近いですか？";
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        chatbotStream({
          answer: firstAnswer,
          substantiveAnswer:
            "電気作業の資格・教育は、配線や設備工事、充電部に触れる・近づく作業、設備の操作・点検で変わります。分かる範囲では、電気作業全般に一つの資格が共通するわけではありません。",
          assumptions: [],
          conditions: ["配線や設備工事", "活線・近接作業", "設備操作・点検"],
          citations: [],
          clarificationQuestion: "実際の作業はどれに近いですか？",
          quickReplies: [
            { label: "配線工事", prompt: "配線工事" },
            { label: "活線・近接", prompt: "充電部付近の作業" },
            { label: "設備操作", prompt: "設備操作・点検" },
          ],
          sources: [],
          source_type: "rag",
          confidence: "low",
          context: {
            topicDomain: "electrical",
            workAction: "unknown",
            equipment: "電気設備",
          },
          requiresHumanReview: true,
        }),
      )
      .mockResolvedValueOnce(
        chatbotStream({
          answer: secondAnswer,
          substantiveAnswer:
            "「作業主任者」は、電気作業全般に共通して選任するものではなく、各規則で指定された特定作業について必要になります。電気作業の文脈では、まず実際の作業内容を確認します。",
          assumptions: ["直前の『電気作業』を引き継いでいます"],
          conditions: ["配線工事か", "活線・近接作業か", "設備操作か"],
          citations: [],
          clarificationQuestion: "実際の電気作業はどれに近いですか？",
          quickReplies: [
            { label: "配線工事", prompt: "電気作業は配線工事" },
            { label: "活線・近接", prompt: "電気作業は活線・近接作業" },
            { label: "設備操作", prompt: "電気作業は設備操作" },
          ],
          sources: [],
          source_type: "rag",
          confidence: "low",
          requiresHumanReview: true,
        }),
      );
    vi.stubGlobal("fetch", fetchMock);
    render(<ChatbotPanel />);

    submitExample("電気作業の資格は？");
    await screen.findByText(/電気作業の資格・教育は、配線や設備工事/);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(
      document.querySelectorAll("[data-chatbot-quick-reply]"),
    ).toHaveLength(3);

    fireEvent.change(screen.getByLabelText("質問入力"), {
      target: { value: "作業主任者" },
    });
    fireEvent.click(screen.getByRole("button", { name: "送信" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    await screen.findByText(
      /作業主任者.*電気作業全般に共通して選任するものではなく/,
    );
    const body = JSON.parse(
      String(fetchMock.mock.calls[1]?.[1]?.body ?? "{}"),
    ) as {
      message?: string;
      history?: unknown;
      context?: Record<string, unknown>;
    };
    expect(body.message).toBe("作業主任者");
    expect(Array.isArray(body.history)).toBe(true);
    expect(body.context).toEqual({
      topicDomain: "electrical",
      workAction: "unknown",
      equipment: "電気設備",
    });
    expect((body.history as Array<{ content: string }>).some((turn) => turn.content.includes(firstAnswer.slice(0, 20)))).toBe(true);
    expect(screen.queryByText("酸欠")).toBeNull();
    expect(screen.queryByText("有機溶剤")).toBeNull();
    expect(screen.queryByText("石綿")).toBeNull();
    expect(
      document.querySelectorAll("[data-chatbot-quick-reply]"),
    ).toHaveLength(3);
    for (const actions of document.querySelectorAll(
      "[data-chatbot-answer-actions]",
    )) {
      expect(actions.querySelectorAll("button").length).toBeLessThanOrEqual(3);
    }
  });

  it("回答は根拠を初期状態で閉じ、回答操作を3件以下にする", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      chatbotStream({
        answer:
          "結論\n高さ2m以上の足場では、墜落のおそれがある箇所に足場種類ごとの墜落防止設備が必要です。わく組足場以外の足場では、手すり等は85cm以上、中桟等は35〜50cmです。［1］［2］\n\n条件\n・足場種類で変わります。\n\n根拠\n・安衛則第563条［1］\n・安衛則第552条［2］\n\n次の質問\n足場の種類は？",
        substantiveAnswer:
          "高さ2m以上の足場では、墜落のおそれがある箇所に足場種類ごとの墜落防止設備が必要です。わく組足場以外の足場では、手すり等は85cm以上、中桟等は35〜50cmです。［1］［2］",
        assumptions: [],
        conditions: ["足場種類で変わります。"],
        sources: [
          {
            law: "労働安全衛生規則（安衛則）",
            article: "第563条",
            text: "高さ二メートル以上の作業場所で、墜落により労働者に危険を及ぼすおそれのある箇所には、わく組足場以外の足場について手すり等及び中桟等を設けること。",
            snippet:
              "高さ二メートル以上／墜落により労働者に危険を及ぼすおそれのある箇所／わく組足場以外の足場　手すり等及び中桟等",
            url: "https://laws.e-gov.go.jp/law/347M50002000032",
          },
          {
            law: "労働安全衛生規則（安衛則）",
            article: "第552条",
            text: "手すり等は高さ八十五センチメートル以上、中桟等は高さ三十五センチメートル以上五十センチメートル以下の設備をいう。",
            snippet:
              "高さ八十五センチメートル以上の手すり等／高さ三十五センチメートル以上五十センチメートル以下の中桟等",
            url: "https://laws.e-gov.go.jp/law/347M50002000032",
          },
        ],
        citations: [
          {
            lawShort: "安衛則",
            fullName: "労働安全衛生規則",
            articleNum: "第563条",
            articleTitle: "作業床",
            issuer: "厚生労働省",
            effectiveDate: "平成21年6月1日施行",
            searchHref: "/law-search?q=安衛則第563条",
            egovHref: "https://laws.e-gov.go.jp/law/347M50002000032",
          },
          {
            lawShort: "安衛則",
            fullName: "労働安全衛生規則",
            articleNum: "第552条",
            articleTitle: "架設通路",
            issuer: "厚生労働省",
            effectiveDate: "平成21年6月1日施行",
            searchHref: "/law-search?q=安衛則第552条",
            egovHref: "https://laws.e-gov.go.jp/law/347M50002000032",
          },
        ],
        clarificationQuestion: "足場の種類は？",
        quickReplies: [
          { label: "枠組足場", prompt: "枠組足場" },
          { label: "単管足場", prompt: "単管足場" },
          { label: "分からない", prompt: "足場種類は不明" },
        ],
        effectiveDateStatus: {
          asOf: "2026-08-09",
          status: "current",
          label: "2026-08-09時点で施行中として確認済みです。",
        },
        source_type: "rag",
        confidence: "low",
        requiresHumanReview: true,
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<ChatbotPanel />);

    fireEvent.change(screen.getByLabelText("質問入力"), {
      target: { value: "足場の手すり高さは？" },
    });
    fireEvent.click(screen.getByRole("button", { name: "送信" }));

    await screen.findByText(/85cm以上/);
    expect(
      screen.getByRole("heading", { name: /安衛法AIの回答/, level: 2 }),
    ).toBeDefined();
    for (const section of ["結論", "条件で変わる点", "確認"]) {
      expect(screen.queryByRole("heading", { name: section })).toBeNull();
    }
    expect(screen.getByRole("list", { name: "主な条件" })).toBeDefined();
    expect(
      screen.queryByRole("heading", { name: "根拠", level: 3 }),
    ).toBeNull();
    expect(
      screen.queryByRole("heading", { name: "次の質問", level: 3 }),
    ).toBeNull();
    expect(screen.getAllByText("足場の種類は？")).toHaveLength(1);
    expect(screen.getByText("足場の種類は？").classList).toContain("border-blue-500");
    expect(screen.getByText("足場の種類は？").classList).toContain("font-semibold");
    expect(
      document.querySelectorAll("[data-chatbot-quick-reply]"),
    ).toHaveLength(3);
    const details = document.querySelector("[data-chatbot-source-details]");
    expect(details).not.toBeNull();
    expect((details as HTMLDetailsElement).open).toBe(false);
    expect(details?.textContent).toContain("施行状態: 現在施行中");
    expect(details?.textContent).toContain("対象 2026-08-09");
    const actions = document.querySelector("[data-chatbot-answer-actions]");
    expect(actions?.querySelectorAll("button").length).toBeLessThanOrEqual(3);
  });

  it("電気分野の主根拠は信頼できるsourceメタデータから法令名・条・項・号を直接表示する", async () => {
    const officialUrl = "https://laws.e-gov.go.jp/law/example";
    const sources = [
      {
        law: "労働安全衛生規則",
        lawShort: "安衛則",
        article: "第346条",
        articleTitle: "低圧活線作業",
        text: "低圧の充電電路の点検、修理等に関する条文。",
        // 本文に項号があっても、locatorとして明示されていない限り推測しない。
        snippet: "第2項では労働者の義務を定める。",
        lawNumber: "昭和47年労働省令第32号",
        applicationStatus: "current" as const,
        asOf: "2026-08-09",
        url: officialUrl,
        sourceFetchedAt: "2026-08-09",
      },
      {
        law: "労働安全衛生規則",
        lawShort: "安衛則",
        article: "第347条第2項",
        articleTitle: "低圧活線近接作業",
        text: "絶縁用防具の装着又は取外しに関する条文。",
        applicationStatus: "current" as const,
        asOf: "2026-08-09",
        url: officialUrl,
      },
      {
        law: "労働安全衛生規則",
        lawShort: "安衛則",
        article: "第341条第1項第2号",
        articleTitle: "高圧活線作業",
        text: "活線作業用器具の使用に関する条文。",
        applicationStatus: "current" as const,
        asOf: "2026-08-09",
        url: officialUrl,
      },
      {
        law: "電気工事士法",
        lawShort: "電気工事士法",
        article: "第3条第2項",
        articleTitle: "電気工事士等",
        text: "一般用電気工作物等の電気工事に関する条文。",
        applicationStatus: "current" as const,
        asOf: "2026-08-09",
        url: officialUrl,
      },
      {
        law: "電気事業法",
        lawShort: "電事法",
        article: "第43条第4項",
        articleTitle: "主任技術者",
        text: "主任技術者の保安監督の職務に関する条文。",
        applicationStatus: "current" as const,
        asOf: "2026-08-09",
        url: officialUrl,
      },
      {
        law: "作業資料",
        article: "2ページ",
        text: "作業時の確認手順。",
        applicationStatus: "unknown" as const,
      },
    ];
    const citations = [
      ["安衛則", "労働安全衛生規則", "第346条", "低圧活線作業"],
      ["安衛則", "労働安全衛生規則", "第347条", "低圧活線近接作業"],
      ["安衛則", "労働安全衛生規則", "第341条", "高圧活線作業"],
      ["電気工事士法", "電気工事士法", "第3条", "電気工事士等"],
      ["電事法", "電気事業法", "第43条", "主任技術者"],
    ].map(([lawShort, fullName, articleNum, articleTitle]) => ({
      lawShort,
      fullName,
      articleNum,
      articleTitle,
      issuer: lawShort === "安衛則" ? "厚生労働省" : "経済産業省",
      searchHref: `/law-search?q=${articleNum}`,
      egovHref: officialUrl,
    }));
    const fetchMock = vi.fn().mockResolvedValue(
      chatbotStream({
        answer: "電気点検の行為と電圧・充電状態によって必要条件が変わります。",
        directAnswer:
          "電気点検の行為と電圧・充電状態によって必要条件が変わります。",
        assumptions: [],
        importantConditions: [],
        sources,
        citations,
        clarificationQuestion: null,
        quickReplies: [],
        effectiveDateStatus: {
          asOf: "2026-08-09",
          status: "current",
          label: "2026-08-09時点で施行中として確認済みです。",
        },
        source_type: "rag",
        confidence: "high",
        requiresHumanReview: true,
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<ChatbotPanel />);

    fireEvent.change(screen.getByLabelText("質問入力"), {
      target: { value: "電気の点検に資格いる？" },
    });
    fireEvent.click(screen.getByRole("button", { name: "送信" }));
    await screen.findByText(/電気点検の行為/);

    const details = document.querySelectorAll("[data-chatbot-source-details]");
    expect(details).toHaveLength(1);
    const entries = details[0]!.querySelectorAll(
      "[data-chatbot-source-entry]",
    );
    expect(entries).toHaveLength(6);
    const expectedLocators = [
      "労働安全衛生規則 第346条",
      "労働安全衛生規則 第347条 第2項",
      "労働安全衛生規則 第341条 第1項 第2号",
      "電気工事士法 第3条 第2項",
      "電気事業法 第43条 第4項",
      "作業資料 資料内位置: 2ページ",
    ];
    entries.forEach((entry, index) => {
      const locator = entry.children[1];
      expect(locator?.hasAttribute("data-chatbot-source-locator")).toBe(true);
      expect(locator?.textContent).toBe(expectedLocators[index]);
      expect(locator?.classList).toContain("font-bold");
      expect(entry.textContent).not.toContain("指定なし");
    });
    const first = entries[0]!;
    expect(first.children[2]?.textContent).toBe("公式原文");
    expect(first.children[2]?.getAttribute("href")).toBe(officialUrl);
    expect(first.children[3]?.textContent).toBe("該当箇所: 第2項では労働者の義務を定める。");
    expect(first.children[4]?.textContent).toBe("法令番号: 昭和47年労働省令第32号");
    expect(first.children[5]?.textContent).toBe("施行状態: 現在施行中・対象 2026-08-09");
    expect(first.children[6]?.textContent).toContain("原典情報");
    expect(entries[5]?.querySelector("a")).toBeNull();
    expect(entries[5]?.children[2]?.textContent).toBe("該当箇所: 作業時の確認手順。");
    expect(entries[5]?.children[3]?.textContent).toBe("施行状態: 確認不能・対象 2026-08-09");
  });

  it("クレーン則22条の床上操作式技能講習の許可句を根拠foldで末尾まで表示する", async () => {
    const officialUrl = "https://laws.e-gov.go.jp/law/347M50002000034#Mp-At_22";
    const exactExcerpt =
      "事業者は、令第二十条第六号に掲げる業務については、クレーン・デリック運転士免許を受けた者でなければ、当該業務に就かせてはならない。ただし、床上で運転し、かつ、当該運転をする者が荷の移動とともに移動する方式のクレーン（以下「床上操作式クレーン」という。）の運転の業務については、床上操作式クレーン運転技能講習を修了した者を当該業務に就かせることができる。";
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        chatbotStream({
          answer:
            "床上操作式クレーンは、所定の技能講習修了者も運転できます。［1］",
          directAnswer:
            "床上操作式クレーンは、所定の技能講習修了者も運転できます。［1］",
          assumptions: [],
          importantConditions: [],
          sources: [
            {
              law: "クレーン等安全規則",
              lawShort: "クレーン則",
              article: "第22条「就業制限」",
              paragraph: "第1項",
              text: exactExcerpt,
              snippet: exactExcerpt,
              applicationStatus: "current",
              asOf: "2026-08-09",
              url: officialUrl,
            },
          ],
          citations: [
            {
              lawShort: "クレーン則",
              fullName: "クレーン等安全規則",
              articleNum: "第22条",
              articleTitle: "就業制限",
              issuer: "厚生労働省",
              searchHref: "/law-search?q=クレーン則第22条",
              egovHref: officialUrl,
            },
          ],
          clarificationQuestion: null,
          quickReplies: [],
          effectiveDateStatus: {
            asOf: "2026-08-09",
            status: "current",
            label: "2026-08-09時点で施行中として確認済みです。",
          },
          source_type: "rag",
          confidence: "high",
          requiresHumanReview: true,
        }),
      ),
    );
    render(<ChatbotPanel />);

    fireEvent.change(screen.getByLabelText("質問入力"), {
      target: { value: "クレーンを運転する資格は？" },
    });
    fireEvent.click(screen.getByRole("button", { name: "送信" }));
    await screen.findByText(/所定の技能講習修了者/);

    const details = document.querySelector(
      "[data-chatbot-source-details]",
    ) as HTMLDetailsElement;
    fireEvent.click(details.querySelector("summary")!);
    const entry = details.querySelector("[data-chatbot-source-entry]");
    expect(entry?.textContent).toContain(
      "床上操作式クレーン運転技能講習を修了した者を当該業務に就かせることができる",
    );
    expect(entry?.textContent).not.toMatch(/運転の業務について(?:は)?…$/);
  });

  it("電気のexact verified unitを240字で切らず、項号・時間数・例外末尾まで根拠foldに表示する", async () => {
    const officialUrl = "https://laws.e-gov.go.jp/law/example";
    const lowVoltageScope =
      "低圧（直流にあつては七百五十ボルト以下、交流にあつては六百ボルト以下である電圧をいう。）の充電電路の敷設若しくは修理の業務又は配電盤室、変電室等区画された場所に設置する低圧の電路のうち充電部分が露出している開閉器の操作の業務";
    const proximityException = `${"低圧の充電電路に近接する場所において作業を行なうときは、当該充電電路に絶縁用防具を装着すること。".repeat(3)}ただし、労働者に絶縁用保護具を着用させ、身体の部分以外の部分が当該充電電路に接触するおそれのないときは、この限りでない。`;
    const sources = [
      {
        law: "労働安全衛生規則",
        lawShort: "安衛則",
        article: "第36条",
        item: "第4号",
        articleTitle: "特別教育を必要とする業務",
        text: lowVoltageScope,
        snippet: lowVoltageScope,
        applicationStatus: "current" as const,
        asOf: "2026-08-09",
        url: officialUrl,
      },
      {
        law: "労働安全衛生規則",
        lawShort: "安衛則",
        article: "第347条",
        paragraph: "第1項",
        articleTitle: "低圧活線近接作業",
        text: proximityException,
        snippet: proximityException,
        applicationStatus: "current" as const,
        asOf: "2026-08-09",
        url: officialUrl,
      },
      {
        law: "電気事業法",
        lawShort: "電事法",
        article: "第43条",
        paragraph: "第5項",
        articleTitle: "主任技術者",
        text: "事業用電気工作物の工事、維持又は運用に従事する者は、主任技術者がその保安のためにする指示に従わなければならない。",
        applicationStatus: "current" as const,
        asOf: "2026-08-09",
        url: officialUrl,
      },
      {
        law: "安全衛生特別教育規程",
        lawShort: "特別教育規程",
        article: "第5条",
        paragraph: "第1項・第2項・第3項",
        articleTitle: "高圧・特別高圧",
        text: "学科教育は合計十一時間以上。実技教育は十五時間以上（充電電路の操作の業務のみを行なう者については一時間以上）。",
        applicationStatus: "current" as const,
        asOf: "2026-08-09",
        url: "https://www.mhlw.go.jp/web/t_doc?dataId=74085000",
      },
      {
        law: "安全衛生特別教育規程",
        lawShort: "特別教育規程",
        article: "第6条",
        paragraph: "第1項・第2項・第3項",
        articleTitle: "低圧",
        text: "学科教育は合計七時間以上。実技教育は七時間以上（開閉器の操作の業務のみを行なう者については一時間以上）。",
        applicationStatus: "current" as const,
        asOf: "2026-08-09",
        url: "https://www.mhlw.go.jp/web/t_doc?dataId=74085000",
      },
    ];
    const fetchMock = vi.fn().mockResolvedValue(
      chatbotStream({
        answer: "電気取扱業務の対象と教育時間を公式原文で確認できます。",
        directAnswer:
          "電気取扱業務の対象と教育時間を公式原文で確認できます。",
        assumptions: [],
        importantConditions: [],
        sources,
        citations: [],
        clarificationQuestion: null,
        quickReplies: [],
        effectiveDateStatus: {
          asOf: "2026-08-09",
          status: "current",
          label: "2026-08-09時点で施行中として確認済みです。",
        },
        source_type: "rag",
        confidence: "high",
        requiresHumanReview: true,
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<ChatbotPanel />);

    fireEvent.change(screen.getByLabelText("質問入力"), {
      target: { value: "電気作業の特別教育について教えて" },
    });
    fireEvent.click(screen.getByRole("button", { name: "送信" }));
    await screen.findByText(/電気取扱業務の対象/);

    const details = document.querySelector(
      "[data-chatbot-source-details]",
    ) as HTMLDetailsElement | null;
    expect(details).not.toBeNull();
    expect(details?.querySelector("summary")?.textContent).toContain("根拠 5件");
    const locatorText = Array.from(details?.querySelectorAll("[data-chatbot-source-locator]") ?? [])
      .map((element) => element.textContent);
    for (const unit of ["第4号", "第1項", "第5項", "第1項・第2項・第3項"]) {
      expect(locatorText.some((text) => text?.split(" ").includes(unit))).toBe(true);
    }
    expect(details?.textContent).toContain("身体の部分以外の部分が当該充電電路に接触するおそれのないときは、この限りでない");
    expect(details?.textContent).toContain("十五時間以上");
    expect(details?.textContent).toContain("七時間以上");
    expect(details?.textContent).toContain("一時間以上");
    expect(details?.textContent).not.toMatch(/フルハーネス|外国人教材/u);
  });

  it("長文回答と根拠が同時にある場合も初期表示の操作を3件以下にする", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      chatbotStream({
        answer: `結論\n${"足場の条件を確認して手すりを設けます。［1］".repeat(45).slice(0, 595)}**足場の例外規定**を確認します。\n\n根拠\n・安衛則第563条［1］`,
        sources: [
          {
            law: "労働安全衛生規則（安衛則）",
            article: "第563条",
            text: "高さ二メートル以上の作業場所で、墜落により労働者に危険を及ぼすおそれのある箇所には、わく組足場以外の足場について手すり等及び中桟等を設けること。",
            snippet:
              "高さ二メートル以上／墜落により労働者に危険を及ぼすおそれのある箇所／わく組足場以外の足場　手すり等及び中桟等",
            url: "https://laws.e-gov.go.jp/law/347M50002000032",
          },
        ],
        source_type: "rag",
        confidence: "low",
        requiresHumanReview: true,
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<ChatbotPanel />);

    fireEvent.change(screen.getByLabelText("質問入力"), {
      target: { value: "足場の手すり高さを詳しく教えて" },
    });
    fireEvent.click(screen.getByRole("button", { name: "送信" }));

    const readMore = await screen.findByText("詳しく読む");
    fireEvent.click(readMore);
    const bold = screen.getByText("足場の例外規定");
    expect(bold.tagName).toBe("STRONG");
    expect(bold.closest("details")).toBe(readMore.closest("details"));
    const answer = document.querySelector("[data-chatbot-answer]");
    expect(answer).not.toBeNull();
    expect(answer?.textContent).not.toContain("**");
    expect(answer?.textContent).toContain("根拠 1件");
    expect(answer?.textContent).not.toContain("条件を追加");
    expect(
      answer?.querySelectorAll("summary, [data-chatbot-answer-actions] button")
        .length,
    ).toBeLessThanOrEqual(3);
  });

  it("確認済み通達を法令根拠と分け、折りたたみ内から公式PDFと該当抜粋へ到達できる", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      chatbotStream({
        answer: "結論\n熱中症の報告体制と悪化防止手順を整えて周知します。［1］",
        sources: [
          {
            law: "労働安全衛生規則（安衛則）",
            article: "第612条の2",
            text: "報告体制及び必要な措置の内容と実施手順を定める。",
            snippet: "報告体制及び必要な措置の内容と実施手順",
            url: "https://laws.e-gov.go.jp/law/347M50002000032",
          },
        ],
        attachedNotices: [
          {
            id: "mhlw-notice-0014",
            docType: "通達",
            title: "労働安全衛生規則の一部を改正する省令の施行等について",
            noticeNumber: "基発0520第6号",
            issuedDateRaw: "令和7年5月20日",
            issuer: "厚生労働省労働基準局長",
            bindingLevel: "indirect",
            detailUrl:
              "https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/0000116133.html",
            sourceUrl:
              "https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/0000116133.html",
            pdfUrl: "https://www.mhlw.go.jp/content/11303000/001490911.pdf",
            category: "heat-stroke",
            source: "A",
            evidenceRole: "related-material",
            locator: "PDF 2ページ 第3 1(1)イ",
            excerpt: "湿球黒球温度（WBGT）が28度以上又は気温が31度以上の場所",
            independentlyCheckedAt: "2026-08-02",
          },
        ],
        attachedLeaflets: [
          {
            id: "mhlw-leaflet-0251",
            title: "働く人の今すぐ使える熱中症ガイド",
            publisher: "厚生労働省",
            publishedDateRaw: "令和5年3月",
            target: "general",
            category: "occupational-health",
            sourceUrl:
              "https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/koyou_roudou/roudoukijun/gyousei/anzen/index.html",
            pdfUrl: "https://www.mhlw.go.jp/content/001103539.pdf",
            detailUrl: null,
            source: "A",
          },
        ],
        source_type: "rag",
        confidence: "medium",
        requiresHumanReview: true,
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<ChatbotPanel />);

    fireEvent.change(screen.getByLabelText("質問入力"), {
      target: { value: "安衛則第612条の2の熱中症対応は？" },
    });
    fireEvent.click(screen.getByRole("button", { name: "送信" }));

    await screen.findByText(/報告体制と悪化防止手順/);
    const details = document.querySelector(
      "[data-chatbot-source-details]",
    ) as HTMLDetailsElement | null;
    expect(details).not.toBeNull();
    expect(details?.open).toBe(false);
    expect(details?.querySelector("summary")?.textContent).toContain("根拠 3件");
    expect(details?.textContent).toContain("関連資料（条文本文とは別）");
    expect(details?.textContent).toContain("基発0520第6号");
    expect(details?.textContent).toContain("PDF 2ページ 第3 1(1)イ");
    expect(details?.textContent).toContain("WBGT");
    expect(
      details?.querySelector('[data-evidence-role="related-material"]'),
    ).not.toBeNull();
    expect(
      screen.getByRole("link", { name: "公式PDF" }).getAttribute("href"),
    ).toBe("https://www.mhlw.go.jp/content/11303000/001490911.pdf");
    expect(details?.textContent).toContain(
      "公式リーフレット（条文本文とは別）",
    );
    expect(details?.textContent).toContain("働く人の今すぐ使える熱中症ガイド");
    expect(details?.textContent).not.toMatch(
      /外国人教材|外国人労働者|フルハーネス|石綿|有機溶剤|酸素欠乏/u,
    );
    expect(
      screen.getByRole("link", { name: "公式資料" }).getAttribute("href"),
    ).toBe("https://www.mhlw.go.jp/content/001103539.pdf");
  });

  it("公式リーフレットだけでも根拠欄を表示し、厚労省以外のURLはリンクにしない", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      chatbotStream({
        answer: "結論\n熱中症対策の公式資料を確認できます。",
        attachedLeaflets: [
          {
            id: "mhlw-leaflet-safe",
            title: "安全な公式リーフレット",
            publisher: "厚生労働省",
            publishedDateRaw: "令和7年6月",
            target: "general",
            category: "heat-stroke",
            sourceUrl: "https://www.mhlw.go.jp/safe-leaflet.html",
            pdfUrl: "https://www.mhlw.go.jp/content/safe-leaflet.pdf",
            detailUrl: null,
            source: "A",
          },
          {
            id: "mhlw-leaflet-untrusted",
            title: "不正な外部URLの資料",
            publisher: "厚生労働省",
            publishedDateRaw: null,
            target: "general",
            category: "heat-stroke",
            sourceUrl: "https://example.com/not-official.html",
            pdfUrl: "javascript:alert(1)",
            detailUrl: "https://mhlw.go.jp.evil.example/phishing",
            source: "A",
          },
        ],
        source_type: "rag",
        confidence: "medium",
        requiresHumanReview: true,
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<ChatbotPanel />);

    fireEvent.change(screen.getByLabelText("質問入力"), {
      target: { value: "熱中症の公式資料は？" },
    });
    fireEvent.click(screen.getByRole("button", { name: "送信" }));

    await screen.findByText(/熱中症対策の公式資料/);
    const details = document.querySelector(
      "[data-chatbot-source-details]",
    ) as HTMLDetailsElement | null;
    expect(details).not.toBeNull();
    expect(details?.querySelector("summary")?.textContent).toContain("根拠 2件");
    expect(details?.textContent).toContain("安全な公式リーフレット");
    expect(details?.textContent).toContain("不正な外部URLの資料");
    expect(screen.getAllByRole("link", { name: "公式資料" })).toHaveLength(1);
    expect(
      screen.getByRole("link", { name: "公式資料" }).getAttribute("href"),
    ).toBe("https://www.mhlw.go.jp/content/safe-leaflet.pdf");
  });
});

describe("ChatbotPanel ログイン済み会員の失敗応答", () => {
  const jsonResponse = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    });

  it("本日の上限（共通利用枠の形）はサーバーの説明を出し、再試行ボタンを出さない", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse(429, {
        error: {
          code: "DAILY_LIMIT_REACHED",
          message: "本日の上限に達しました。日本時間の次の0時に回復します。",
          resetAt: "2026-11-09T00:00:00+09:00",
        },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<ChatbotPanel />);

    submitExample("足場の手すりは？");

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("本日の上限に達しました");
    expect(alert.textContent).not.toContain("回答を取得できませんでした");
    expect(screen.queryByRole("button", { name: "再試行" })).toBeNull();
  });

  it("入力の安全確認で止まった（共通利用枠の形）ときも画面が落ちず、説明を出す", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse(422, {
        error: {
          code: "SAFETY_BLOCKED",
          reason: "pii",
          message: "氏名や電話番号を除いて入力してください。",
        },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<ChatbotPanel />);

    submitExample("足場の手すりは？");

    await waitFor(() =>
      expect(document.body.textContent).toContain(
        "氏名や電話番号を除いて入力してください。",
      ),
    );
    // 送信欄は使える状態に戻る
    expect(screen.getByRole("textbox")).toBeTruthy();
  });

  it("混雑（再試行で直るもの）はサーバーの説明と再試行ボタンを出す", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse(429, {
        error: {
          code: "BURST_LIMITED",
          message: "短時間の利用が集中しています。60秒後に再度お試しください。",
        },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<ChatbotPanel />);

    submitExample("足場の手すりは？");

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("60秒後に再度お試しください");
    expect(await screen.findByRole("button", { name: "再試行" })).toBeTruthy();
  });
});

it("ホーム引継ぎだけでは外部送信せず、送信ボタンで一度だけ送る", async () => {
  const send = vi.fn().mockImplementation(() => new Promise(() => {}));
  vi.stubGlobal("fetch", send);
  render(<ChatbotPanel initialQuestion="足場の手すりは？" />);
  expect(send).not.toHaveBeenCalled();
  expect((screen.getByRole("textbox") as HTMLTextAreaElement).value).toBe("足場の手すりは？");
  fireEvent.click(screen.getByRole("button", { name: "送信" }));
  await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.queryByRole("checkbox")).toBeNull();
});
it("認証失敗で質問を入力欄に戻す", async () => {
  const send = vi.fn().mockResolvedValue(
    new Response(
      JSON.stringify({ error: { code: "UNAUTHORIZED", message: "ログインが必要です" } }),
      { status: 401 },
    ),
  );
  vi.stubGlobal("fetch", send);
  render(<ChatbotPanel />);
  submitExample("足場の手すりは？");

  const alert = await screen.findByRole("alert");
  expect(alert.textContent).toContain("ログインが必要です");
  // 入力欄はeffectで同期するため、エラー表示と同時に完了するとは限らない。
  await waitFor(() => {
    expect((screen.getByRole("textbox") as HTMLTextAreaElement).value).toBe("足場の手すりは？");
    expect((screen.getByRole("button", { name: "送信" }) as HTMLButtonElement).disabled).toBe(false);
  });
  expect(send).toHaveBeenCalledTimes(1);
});
it("サーバー検証済みProのときだけ購入カードを消し、質問は自動送信しない", async () => {
  const send=vi.fn().mockResolvedValue(new Response(JSON.stringify({error:{code:"DAILY_LIMIT_REACHED",message:"上限です",upgrade:true}}),{status:429}));
  vi.stubGlobal("fetch",send);render(<ChatbotPanel />);submitExample("足場の手すりは？");
  await screen.findByText(PUBLIC_COMMERCE_PAUSED ? "今日の利用上限に達しました。" : "上限です");
  if (!PUBLIC_COMMERCE_PAUSED) await screen.findByRole("link",{name:"月額980円で続ける"});
  fireEvent(window,new CustomEvent("anzen-entitlement-changed",{detail:{plan:"pro",syncState:"pending"}}));
  expect(screen.queryByRole("link",{name:"月額980円で続ける"}) !== null).toBe(!PUBLIC_COMMERCE_PAUSED);
  fireEvent(window,new CustomEvent("anzen-entitlement-changed",{detail:{plan:"pro",syncState:"verified"}}));
  expect(screen.queryByRole("link",{name:"月額980円で続ける"})).toBeNull();
  expect(send).toHaveBeenCalledTimes(1);
});
