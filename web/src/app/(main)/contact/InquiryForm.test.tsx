
// @vitest-environment jsdom
import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getInquiryPrefill } from "@/lib/inquiry/topics";
import { takeInquiryEvents } from "@/lib/inquiry/analytics";
import { OPTIONAL_TRACKING_CONSENT_KEY } from "@/lib/analytics-privacy";
import InquiryForm from "./InquiryForm";
import { draftStorageKey, freshDraft, writeDraft } from "./inquiry-draft";

const fetchMock = vi.fn();

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

async function select(label: string) {
  const radio = screen.getByRole("radio", { name: label });
  await waitFor(() => expect(radio.matches(":enabled")).toBe(true));
  fireEvent.click(radio);
}

async function prepare() {
  const name = screen.getByLabelText("お名前");
  await waitFor(() => expect(name.matches(":enabled")).toBe(true));
  fireEvent.change(name, { target: { value: "研修 担当" } });
  fireEvent.change(screen.getByLabelText("メールアドレス"), { target: { value: "visitor@example.invalid" } });
  fireEvent.change(screen.getByLabelText("内容"), { target: { value: "来月の講習を相談したいです。" } });
  fireEvent.click(screen.getByRole("button", { name: "内容を確認する" }));
}

describe("/contact form", () => {
  it("案内から直接フォームを開いても下書きの扱いが分かり、訂正例はURLを求めない", async () => {
    render(<InquiryForm prefill={getInquiryPrefill({ theme: "data-correction" })} />);
    const link = screen.getByRole("link", { name: "入力情報と下書きの取り扱い" });
    expect(link.getAttribute("href")).toBe("/privacy#collection");
    expect(link.compareDocumentPosition(screen.getByLabelText("お名前")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const insert = screen.getByRole("button", { name: "例文を入れる" });
    await waitFor(() => expect(insert.matches(":enabled")).toBe(true));
    fireEvent.click(insert);
    const text = (screen.getByLabelText("内容") as HTMLTextAreaElement).value;
    expect(text).toContain("ページ名");
    expect(text).not.toContain("URL");
  });

  it("フォーム送信が使えないときは用件を選ぶ前に連絡先を表示する", () => {
    render(<InquiryForm deliveryAvailable={false} fallbackEmail="fallback@example.invalid" />);
    expect(screen.queryByLabelText("お名前")).toBeNull();
    expect(screen.getByRole("status").textContent).toContain("フォーム送信を利用できない");
    expect(screen.getByRole("link", { name: "fallback@example.invalid" }).getAttribute("href")).toBe("mailto:fallback@example.invalid");
  });

  it("shows public reasons then asks only for fields relevant to the selected reason", async () => {
    render(<InquiryForm />);
    expect(screen.getAllByRole("radio")).toHaveLength(PUBLIC_COMMERCE_PAUSED ? 2 : 5);
    expect(screen.queryByLabelText("お名前")).toBeNull();
    if (PUBLIC_COMMERCE_PAUSED) {
      expect(screen.queryByRole("radio", { name: "出張講習" })).toBeNull();
      expect(screen.queryByRole("radio", { name: "自動化・業務委託" })).toBeNull();
      expect(screen.queryByRole("radio", { name: "AI導入の相談" })).toBeNull();
    } else {
      await select("出張講習");
      expect(screen.getByLabelText(/参加人数/, { selector: "input" })).toBeDefined();
      expect(screen.getByLabelText(/開催地域/, { selector: "input" })).toBeDefined();
      expect(screen.getByLabelText(/電話番号/, { selector: "input" }).getAttribute("type")).toBe("tel");
      expect(screen.getByLabelText("メールアドレス").getAttribute("type")).toBe("email");
      await select("自動化・業務委託");
      expect(screen.getByLabelText(/予算感/, { selector: "input" })).toBeDefined();
      expect(screen.queryByLabelText(/参加人数/, { selector: "input" })).toBeNull();
      await select("AI導入の相談");
      expect(screen.getByLabelText(/会社名・団体名/, { selector: "input" })).toBeDefined();
    }
    await select("サイトへのご意見・訂正");
    expect(screen.queryByLabelText(/予算感/, { selector: "input" })).toBeNull();
    expect(screen.queryByLabelText(/電話番号/, { selector: "input" })).toBeNull();
    await select("その他");
    expect(screen.getByLabelText("内容")).toBeDefined();
    expect(screen.queryByLabelText(/希望時期/, { selector: "input" })).toBeNull();
  });

  it("prefills a known theme from a slide link and restores an editable draft", async () => {
    const prefill = getInquiryPrefill({ category: "training", theme: "heat-illness-training" });
    const mounted = render(<InquiryForm prefill={prefill} />);
    if (PUBLIC_COMMERCE_PAUSED) {
      expect(screen.queryByRole("radio", { name: "出張講習" })).toBeNull();
      expect(screen.queryByLabelText("お名前")).toBeNull();
      return;
    }
    await waitFor(() => expect(screen.getByLabelText("お名前").matches(":enabled")).toBe(true));
    expect(screen.getByRole("radio", { name: "出張講習", checked: true })).toBeDefined();
    expect(screen.getByLabelText(/テーマ/, { selector: "input" })).toHaveProperty("value", "熱中症予防");
    fireEvent.click(screen.getByRole("button", { name: "例文を入れる" }));
    const text = (screen.getByLabelText("内容") as HTMLTextAreaElement).value;
    expect(text).toContain("安全研修");
    mounted.unmount();
    render(<InquiryForm prefill={prefill} />);
    await waitFor(() => expect(screen.getByLabelText("内容")).toHaveProperty("value", text));
    fireEvent.click(screen.getByRole("button", { name: "下書きを消去" }));
    expect(screen.getByLabelText("内容")).toHaveProperty("value", "");
  });

  it("keeps each linked category's draft separate when switching and reopening", async () => {
    const prefill = getInquiryPrefill({ category: "other" });
    const mounted = render(<InquiryForm prefill={prefill} />);
    await waitFor(() => expect(screen.getByLabelText("内容").matches(":enabled")).toBe(true));
    fireEvent.change(screen.getByLabelText("内容"), { target: { value: "開示の依頼" } });
    await select(PUBLIC_COMMERCE_PAUSED ? "サイトへのご意見・訂正" : "出張講習");
    expect(screen.getByLabelText("内容")).toHaveProperty("value", "");
    fireEvent.change(screen.getByLabelText("内容"), { target: { value: "講習の相談" } });
    mounted.unmount();

    render(<InquiryForm prefill={prefill} />);
    await waitFor(() => expect(screen.getByLabelText("内容")).toHaveProperty("value", "開示の依頼"));
    expect(screen.getByRole("radio", { name: "その他", checked: true })).toBeDefined();
    await select(PUBLIC_COMMERCE_PAUSED ? "サイトへのご意見・訂正" : "出張講習");
    expect(screen.getByLabelText("内容")).toHaveProperty("value", "講習の相談");
    fireEvent.click(screen.getByRole("button", { name: "下書きを消去" }));
    await select("その他");
    expect(screen.getByLabelText("内容")).toHaveProperty("value", "開示の依頼");
  });

  it("respects visibility when restoring a shared draft", async () => {
    const prefill = getInquiryPrefill({});
    writeDraft(draftStorageKey(prefill), { ...freshDraft(prefill), category: "automation", message: "保存した下書き" }, null);
    render(<InquiryForm />);
    await waitFor(() => expect(screen.getByRole("radio", { name: "その他" }).matches(":enabled")).toBe(true));
    expect(screen.queryByDisplayValue("保存した下書き") !== null).toBe(!PUBLIC_COMMERCE_PAUSED);
  });

  it("ignores a legacy draft saved for a different category at the privacy entry point", async () => {
    const prefill = getInquiryPrefill({ category: "other" });
    writeDraft(draftStorageKey(prefill), { ...freshDraft(prefill), category: "training", message: "講習の相談" }, null);
    render(<InquiryForm prefill={prefill} />);
    await waitFor(() => expect(screen.getByLabelText("内容").matches(":enabled")).toBe(true));
    expect(screen.getByRole("radio", { name: "その他", checked: true })).toBeDefined();
    expect(screen.getByLabelText("内容")).toHaveProperty("value", "");
  });

  it("uses a shared draft without a prefill and does not extend its lifetime when reading", async () => {
    const mounted = render(<InquiryForm />);
    await select(PUBLIC_COMMERCE_PAUSED ? "サイトへのご意見・訂正" : "出張講習");
    fireEvent.change(screen.getByLabelText("内容"), { target: { value: "相談の下書き" } });
    await select("その他");
    const key = draftStorageKey(getInquiryPrefill({}));
    const saved = localStorage.getItem(key);
    mounted.unmount();
    const restored = render(<InquiryForm />);
    await waitFor(() => expect(screen.getByLabelText("内容")).toHaveProperty("value", "相談の下書き"));
    expect(localStorage.getItem(key)).toBe(saved);
    restored.unmount();

    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(saved!), expires: Date.now() - 1 }));
    render(<InquiryForm />);
    await waitFor(() => expect(localStorage.getItem(key)).toBeNull());
    expect(screen.queryByLabelText("内容")).toBeNull();
  });

  it("distinguishes a topic from a category with the same name", () => {
    const category = getInquiryPrefill({ category: "automation" });
    const topic = getInquiryPrefill({ category: "automation", theme: "automation" });
    if (PUBLIC_COMMERCE_PAUSED) {
      expect(category.category).toBe("");
      expect(topic.category).toBe("");
      return;
    }
    expect(draftStorageKey(topic)).not.toBe(draftStorageKey(category));
  });

  it.each(["training-materials", "safety-sign-customization", "ky-document-automation"])(
    "メールの件名は定義済みの相談テーマだけを引き継ぐ（%s）", async (theme) => {
      const prefill = getInquiryPrefill({ theme });
      render(<InquiryForm prefill={prefill} deliveryAvailable={false} fallbackEmail="fallback@example.invalid" />);
      if (PUBLIC_COMMERCE_PAUSED) {
        expect(screen.queryByLabelText(/テーマ/)).toBeNull();
        expect(screen.getByRole("link", { name: "fallback@example.invalid" }).getAttribute("href")).toBe("mailto:fallback@example.invalid");
        return;
      }
      const input = screen.getByLabelText(/テーマ/, { selector: "input" });
      await waitFor(() => expect(input.matches(":enabled")).toBe(true));
      const link = screen.getByRole("link", { name: "fallback@example.invalid" });
      expect(link.getAttribute("href")).toBe("mailto:fallback@example.invalid?subject=" + encodeURIComponent(prefill.theme));
      fireEvent.change(input, { target: { value: "自由入力" } });
      expect(link.getAttribute("href")).toBe("mailto:fallback@example.invalid");
    },
  );

  it("shows a working email fallback and preserves input when delivery is unconfigured", async () => {
    render(<InquiryForm prefill={{ category: PUBLIC_COMMERCE_PAUSED ? "other" : "training", theme: "" }} deliveryAvailable={false} fallbackEmail="fallback@example.invalid" />);
    await prepare();
    expect(screen.getByRole("status").textContent).toContain("フォーム送信を利用できない");
    expect(screen.queryByText(/運営者に届きます/)).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "送信する" }));
    expect(screen.getByRole("alert").textContent).toContain("送信できませんでした。メールで連絡してください。");
    expect(screen.getByRole("link", { name: "fallback@example.invalid" }).getAttribute("href")).toBe("mailto:fallback@example.invalid");
    fireEvent.click(screen.getByRole("button", { name: "入力に戻る" }));
    expect(screen.getByLabelText("内容")).toHaveProperty("value", "来月の講習を相談したいです。");
  });

  it("sends only after review, keeps the key after failure, and clears the draft on a real receipt", async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ ok: false }, { status: 503 }));
    fetchMock.mockResolvedValueOnce(Response.json({ ok: true, referenceId: "INQ-123", confirmationSent: false }));
    const prefill = PUBLIC_COMMERCE_PAUSED
      ? { category: "feedback", theme: "掲載内容の訂正" } as const
      : { category: "automation", theme: "帳票の自動化" } as const;
    render(<InquiryForm prefill={prefill} />);
    await prepare();
    expect(screen.getByRole("heading", { name: "送信内容の確認" })).toBeDefined();
    expect(fetchMock).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "送信する" }));
    expect((await screen.findByRole("alert")).textContent).toContain("送信できませんでした");
    fireEvent.click(screen.getByRole("button", { name: "送信する" }));
    expect(await screen.findByText("INQ-123")).toBeDefined();
    expect(screen.getByText(/通常3営業日/)).toBeDefined();
    expect(screen.getByRole("heading", { name: "送信内容の控え" })).toBeDefined();
    expect(screen.getByText("visitor@example.invalid")).toBeDefined();
    expect(fetchMock.mock.calls[0][1].headers["Idempotency-Key"]).toBe(fetchMock.mock.calls[1][1].headers["Idempotency-Key"]);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject(prefill);
    expect(localStorage.length).toBe(0);
    expect(takeInquiryEvents()).toEqual([]);
  });

  it("copies and prints the on-screen receipt and queues only consented coarse events", async () => {
    vi.stubEnv("NEXT_PUBLIC_GA_MEASUREMENT_ID", "G-UNITTEST01");
    localStorage.setItem(OPTIONAL_TRACKING_CONSENT_KEY, "granted");
    const clipboard = Object.getOwnPropertyDescriptor(navigator, "clipboard");
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    try {
      fetchMock.mockResolvedValueOnce(Response.json({ ok: true, referenceId: "INQ-123", confirmationSent: false }));
      const category = PUBLIC_COMMERCE_PAUSED ? "other" : "training";
      render(<InquiryForm prefill={{ category, theme: "熱中症予防" }} />);
      await prepare();
      fireEvent.click(screen.getByRole("button", { name: "送信する" }));
      await screen.findByRole("heading", { name: "送信内容の控え" });
      fireEvent.click(screen.getByRole("button", { name: "控えをコピー" }));
      expect(await screen.findByText("控えをコピーしました。")).toBeDefined();
      expect(writeText.mock.calls[0][0]).toContain("INQ-123");
      expect(writeText.mock.calls[0][0]).toContain("visitor@example.invalid");
      fireEvent.click(screen.getByRole("button", { name: "控えを印刷" }));
      expect(print).toHaveBeenCalledOnce();
      const events = takeInquiryEvents();
      expect(events.map(({ event, service }) => [event, service])).toEqual([
        ["inquiry_submit_click", category], ["generate_lead", category],
      ]);
      expect(JSON.stringify(events)).not.toMatch(/INQ-123|visitor@|熱中症予防|研修 担当/);
      expect(takeInquiryEvents()).toEqual([]);
    } finally {
      if (clipboard) Object.defineProperty(navigator, "clipboard", clipboard);
      else Reflect.deleteProperty(navigator, "clipboard");
      print.mockRestore();
    }
  });
});
