
"use client";

import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import { type FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle, Mail } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import { InputWithVoice, TextareaWithVoice } from "@/components/voice-input-field";
import { inquiryFieldLimits, inquirySchema } from "@/lib/inquiry/schema";
import { queueInquiryEvent } from "@/lib/inquiry/analytics";
import { isPublicInquiryCategory, inquiryCategories, inquiryLabels, type InquiryCategory, type InquiryPrefill } from "@/lib/inquiry/topics";
import {
  clearDraft, draftStorageKey, freshDraft, readDraft, writeDraft,
  type DraftField, type InquiryDraft,
} from "./inquiry-draft";

const NO_PREFILL: InquiryPrefill = { category: "", theme: "" };

// URLで指定されたテーマは、その用件を選んでいる間だけ使う。
function draftContext(prefill: InquiryPrefill, category: InquiryDraft["category"]): InquiryPrefill {
  return !prefill.category || category === prefill.category ? prefill : { category, theme: "" };
}

function restoreDraft(context: InquiryPrefill) {
  const saved = readDraft(draftStorageKey(context));
  if (saved && !isPublicInquiryCategory(saved.draft.category)) return null;
  // 旧版では用件を変更してもリンク元の保存先に書き込んでいた。
  if (context.category && saved?.draft.category !== context.category) return null;
  return saved;
}

const primary = "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 font-bold text-white hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-60";
const secondary = "inline-flex min-h-12 items-center justify-center rounded-xl border border-slate-400 px-5 py-3 font-bold text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:text-white dark:hover:bg-slate-800";
const inputClass = "mt-1.5 min-h-12 w-full rounded-xl border border-slate-400 bg-white px-3 py-2 text-base text-slate-950 focus-visible:outline-2 focus-visible:outline-emerald-700 dark:bg-slate-900 dark:text-white";
const card = "rounded-2xl border border-slate-200 bg-white p-4 sm:p-7 dark:border-slate-700 dark:bg-slate-900";

const autocomplete: Partial<Record<DraftField, string>> = { name: "name", email: "email", phone: "tel", company: "organization" };

const labels = {
  name: ["お名前", "Name"], email: ["メールアドレス", "Email"], message: ["内容", "Message"],
  theme: ["テーマ", "Topic"], company: ["会社名・団体名", "Company or organisation"], phone: ["電話番号", "Phone"],
  timing: ["希望時期", "Preferred date"], participants: ["参加人数", "Number of participants"],
  region: ["開催地域", "Location"], format: ["実施方法", "Format"], budget: ["予算感", "Budget"],
} satisfies Record<DraftField, [string, string]>;

const optionalFields = {
  training: ["theme", "company", "phone", "timing", "participants", "region", "format", "budget"],
  automation: ["theme", "company", "phone", "timing", "budget"],
  ai: ["theme", "company", "phone", "timing", "budget"],
  feedback: ["theme"],
  other: ["theme"],
} satisfies Record<(typeof inquiryCategories)[number], DraftField[]>;

const examples = {
  training: ["現場の安全研修をお願いしたいです。参加者は新入社員が中心です。事例紹介とグループでの演習を組み合わせたいです。", "We would like safety training for new employees, with examples and a group exercise."],
  automation: ["毎週、複数のExcelファイルから数値を転記しています。集計を自動化し、担当者が確認する項目だけを一覧にしたいです。", "We copy numbers from several Excel files each week. We'd like to automate the summary and flag items for review."],
  ai: ["定型の報告書を作る業務にAIを使いたいです。試行する業務の選び方と、入力データや確認手順を相談したいです。", "We'd like to trial AI for routine reports and discuss which tasks, inputs and review steps to use."],
  feedback: ["ページ名：\n見出し・該当箇所：\n気づいた点：\n参考資料（あれば）：", "Page title:\nHeading or section:\nFeedback:\nSource (optional):"],
  other: ["お問い合わせしたいこと：\n確認したいこと：", "Reason for contacting us:\nWhat I'd like to find out:"],
} satisfies Record<(typeof inquiryCategories)[number], [string, string]>;

const formats = {
  online: ["オンライン", "Online"],
  visit: ["訪問", "On site"],
  undecided: ["未定", "Undecided"],
} as const;

type Receipt = {
  referenceId: string;
  confirmationSent: boolean;
  category: InquiryCategory;
  fields: [string, string][];
};
type SendError = "delivery" | "rate" | "pending" | "validation";

export default function InquiryForm({
  prefill: requested = NO_PREFILL,
  fallbackEmail = null,
  deliveryAvailable = true,
}: {
  prefill?: InquiryPrefill;
  fallbackEmail?: string | null;
  deliveryAvailable?: boolean;
}) {
  const prefill = isPublicInquiryCategory(requested.category) ? requested : NO_PREFILL;
  const { language } = useLanguage();
  const lang = language === "en" ? "en" : "ja";
  const l = (ja: string, en: string) => lang === "en" ? en : ja;
  const [draft, setDraft] = useState(() => freshDraft(prefill));
  const [ready, setReady] = useState(false);
  const [website, setWebsite] = useState("");
  const [review, setReview] = useState(false);
  const [sending, setSending] = useState(false);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [copyStatus, setCopyStatus] = useState("");
  const [error, setError] = useState<SendError | null>(null);
  const [validation, setValidation] = useState<string | null>(null);
  const [submissionKey, setSubmissionKey] = useState<string | null>(null);
  const submitting = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const storageKey = draftStorageKey(draftContext(prefill, draft.category));
  const fields = draft.category ? optionalFields[draft.category] : [];

  useEffect(() => {
    let active = true;
    queueMicrotask(async () => {
      if (!active) return;
      const stored = restoreDraft(prefill);
      if (stored) {
        setDraft(stored.draft);
        setSubmissionKey(stored.submissionKey);
      }
      if (prefill.topic === "ppe-selection") {
        const { consumePpeConsultDraft } = await import("@/lib/ppe-consult-draft");
        if (!active) return;
        const text = consumePpeConsultDraft();
        if (text) {
          const next = { ...(stored?.draft ?? freshDraft(prefill)), message: text };
          setDraft(next);
          writeDraft(draftStorageKey(prefill), next, null);
          setSubmissionKey(null);
        }
      }
      setReady(true);
    });
    return () => { active = false; };
  }, [prefill]);

  useEffect(() => {
    if (review || receipt) heading.current?.focus();
  }, [review, receipt]);

  function update<K extends keyof InquiryDraft>(field: K, value: InquiryDraft[K]) {
    const next = { ...draft, [field]: value };
    if (field === "category") next.theme = "";
    setDraft(next);
    writeDraft(storageKey, next, null);
    setSubmissionKey(null);
    setValidation(null);
    setError(null);
  }

  function selectCategory(category: InquiryCategory) {
    if (!prefill.category) {
      update("category", category);
      return;
    }
    const context = draftContext(prefill, category);
    const saved = restoreDraft(context);
    setDraft(saved?.draft ?? freshDraft(context));
    setSubmissionKey(saved?.submissionKey ?? null);
    setValidation(null);
    setError(null);
  }

  function reset() {
    clearDraft(storageKey);
    setDraft(freshDraft(draftContext(prefill, draft.category)));
    setWebsite("");
    setSubmissionKey(null);
    setError(null);
    setValidation(null);
    setReview(false);
    setReceipt(null);
    setCopyStatus("");
  }

  function payload() {
    return {
      category: draft.category,
      name: draft.name,
      email: draft.email,
      message: draft.message,
      website,
      ...Object.fromEntries(fields.filter((field) => draft[field].trim()).map((field) => [field, draft[field]])),
    };
  }

  function reviewInput(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = inquirySchema.safeParse({ ...payload(), website: "" });
    if (!result.success) {
      const field = result.error.issues[0]?.path[0] as DraftField | undefined;
      const label = field && labels[field] ? l(...labels[field]) : l("入力内容", "Your details");
      setValidation(l(label + "を確認してください。", "Check " + label.toLowerCase() + "."));
      if (field) document.getElementById("inquiry-" + field)?.focus();
      return;
    }
    setError(null);
    setReview(true);
  }

  async function send() {
    if (submitting.current || !draft.category) return;
    const category = draft.category;
    queueInquiryEvent({ event: "inquiry_submit_click", service: category });
    if (!deliveryAvailable) {
      setError("delivery");
      return;
    }
    submitting.current = true;
    setSending(true);
    setError(null);
    try {
      const nonce = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");
      const key = submissionKey ?? (Date.now().toString(36) + "." + nonce());
      setSubmissionKey(key);
      writeDraft(storageKey, draft, key);
      const submitted = payload();
      const response = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": key },
        body: JSON.stringify(submitted),
      });
      const result = await response.json().catch(() => null);
      if (response.ok && result?.ok === true && typeof result.referenceId === "string") {
        clearDraft(storageKey, key);
        const values: DraftField[] = ["name", "email", ...fields, "message"];
        const confirmationSent = result.confirmationSent === true;
        setReceipt({
          referenceId: result.referenceId,
          confirmationSent,
          category,
          fields: confirmationSent ? [] : [
            [l("ご用件", "Reason for contacting us"), inquiryLabels[category][lang]],
            ...values.filter((field) => draft[field].trim()).map((field): [string, string] => [
              l(...labels[field]),
              field === "format" ? formats[draft.format as keyof typeof formats][lang === "ja" ? 0 : 1] : draft[field].trim(),
            ]),
          ],
        });
        queueInquiryEvent({ event: "generate_lead", service: category });
        return;
      }
      if (response.status === 429) setError("rate");
      else if (result?.error?.code === "request_in_progress") setError("pending");
      else if ([400, 409, 413].includes(response.status)) setError("validation");
      else setError("delivery");
    } catch {
      setError("delivery");
    } finally {
      submitting.current = false;
      setSending(false);
    }
  }

  function showExample() {
    if (!draft.category) return;
    const example = l(...examples[draft.category]);
    const message = draft.message.trim();
    if (message.includes(example)) return;
    const next = message ? message + "\n\n" + example : example;
    if (next.length <= inquiryFieldLimits.message) update("message", next);
    document.getElementById("inquiry-message")?.focus();
  }

  function fieldInput(field: DraftField, required = false) {
    const id = "inquiry-" + field;
    const labelId = id + "-label";
    const type = field === "email" ? "email" : field === "phone" ? "tel" : "text";
    const label = l(...labels[field]);
    return (
      <div key={field} className="min-w-0">
        <label id={labelId} htmlFor={id} className="mb-1.5 block text-sm font-bold">
          {label}
          {!required && <span className="ml-2 text-xs font-normal text-slate-600 dark:text-slate-300">{l("任意", "Optional")}</span>}
        </label>
        {field === "format" ? (
          <select id={id} value={draft[field]} onChange={(event) => update(field, event.target.value)} className={inputClass}>
            <option value="">{l("選択してください", "Select a format")}</option>
            {Object.entries(formats).map(([value, names]) => <option key={value} value={value}>{names[lang === "ja" ? 0 : 1]}</option>)}
          </select>
        ) : (
          <InputWithVoice id={id} name={field} type={type} autoComplete={autocomplete[field]} required={required}
            voiceLabel={label} voiceLabelId={labelId} maxLength={inquiryFieldLimits[field]} value={draft[field]}
            onChange={(event) => update(field, event.target.value.slice(0, inquiryFieldLimits[field]))} className={inputClass} />
        )}
      </div>
    );
  }

  // 件名には選択された定義済みテーマだけを使い、自由入力をURLに含めない。
  const mailSubject = prefill.topic && prefill.theme && prefill.category === draft.category && prefill.theme === draft.theme
    ? "?subject=" + encodeURIComponent(prefill.theme)
    : "";
  const addressLink = fallbackEmail && <a href={"mailto:" + fallbackEmail + mailSubject} className="inline-flex min-h-11 items-center gap-2 break-all font-bold underline"><Mail className="size-4 shrink-0" aria-hidden="true" />{fallbackEmail}</a>;
  const unavailableNotice = !deliveryAvailable && (
    <div role="status" className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-amber-950">
      <p>{fallbackEmail
        ? l("フォーム送信を利用できないため、メールでご連絡ください。", "The form is unavailable. Please contact us by email.")
        : l("フォーム送信を利用できません。時間をおいてお試しください。", "The form is unavailable. Please try again later.")}</p>
      {addressLink}
    </div>
  );
  const deliveryText = fallbackEmail
    ? l("送信できませんでした。メールで連絡してください。", "We couldn't send your inquiry. Please contact us by email.")
    : l("送信できませんでした。時間をおいてお試しください。", "We couldn't send your inquiry. Please try again later.");

  if (receipt) {
    const referenceLabel = l("受付番号", "Reference");
    const returnHref = PUBLIC_COMMERCE_PAUSED ? "/" : receipt.category === "training" ? "/services/training"
      : receipt.category === "automation" || receipt.category === "ai" ? "/services/automation" : "/";
    const receiptText = [
      referenceLabel + " " + receipt.referenceId,
      ...receipt.fields.map(([label, value]) => label + "\n" + value),
    ].join("\n\n");
    async function copyReceipt() {
      try {
        await navigator.clipboard.writeText(receiptText);
        setCopyStatus(l("控えをコピーしました。", "Receipt copied."));
      } catch {
        setCopyStatus(l("コピーできませんでした。控えを選択してコピーしてください。", "Select the receipt text to copy it."));
      }
    }
    return (
      <section data-inquiry-receipt className={card + " space-y-4"} aria-labelledby="inquiry-receipt">
        <CheckCircle aria-hidden="true" className="size-10 text-emerald-700 dark:text-emerald-300 print:hidden" />
        <h2 ref={heading} tabIndex={-1} id="inquiry-receipt" className="text-2xl font-black">{l("お問い合わせを受け付けました", "Inquiry received")}</h2>
        <p>{referenceLabel} <strong>{receipt.referenceId}</strong></p>
        <p>{l("通常3営業日を目安に、入力したメールアドレスへご連絡します。", "We usually reply to your email address within three business days.")}</p>
        {!receipt.confirmationSent && (
          <div className="space-y-3">
            <h3 className="text-lg font-bold">{l("送信内容の控え", "Your receipt")}</h3>
            <dl className="grid gap-3">
              {receipt.fields.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-sm font-bold">{label}</dt>
                  <dd className="mt-1 whitespace-pre-wrap wrap-anywhere">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-wrap gap-2 print:hidden">
              <button type="button" className={secondary} onClick={copyReceipt}>{l("控えをコピー", "Copy receipt")}</button>
              <button type="button" className={secondary} onClick={() => window.print()}>{l("控えを印刷", "Print receipt")}</button>
            </div>
            <p role="status" className="text-sm print:hidden">{copyStatus}</p>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3 print:hidden">
          <button type="button" className={secondary} onClick={reset}>{l("別の問い合わせをする", "Start another inquiry")}</button>
          <Link href={returnHref} className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">
            {returnHref === "/" ? l("トップへ戻る", "Back to home") : l("サービス案内へ戻る", "Back to service details")}
          </Link>
        </div>
      </section>
    );
  }

  if (review && draft.category) {
    const reviewFields: DraftField[] = ["name", "email", "message", ...fields];
    return (
      <section className={card + " space-y-5"} aria-labelledby="inquiry-review">
        <h2 ref={heading} tabIndex={-1} id="inquiry-review" className="text-2xl font-black">{l("送信内容の確認", "Review your inquiry")}</h2>
        <dl className="divide-y divide-slate-200 dark:divide-slate-700">
          <div className="py-3"><dt className="text-sm font-bold">{l("ご用件", "Reason for contacting us")}</dt><dd className="mt-1">{inquiryLabels[draft.category][lang]}</dd></div>
          {reviewFields.filter((field) => draft[field].trim()).map((field) => (
            <div key={field} className="py-3">
              <dt className="text-sm font-bold">{l(...labels[field])}</dt>
              <dd className="mt-1 whitespace-pre-wrap wrap-anywhere">{field === "format" ? formats[draft.format as keyof typeof formats][lang === "ja" ? 0 : 1] : draft[field]}</dd>
            </div>
          ))}
        </dl>
        {error && (
          <div role="alert" className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-red-950">
            <p>{{
              delivery: deliveryText,
              rate: l("短時間に複数回の送信がありました。時間をおいてお試しください。", "Too many requests. Please wait before trying again."),
              pending: l("同じ内容を送信中です。少し待ってからお試しください。", "This inquiry is being sent. Please wait before trying again."),
              validation: l("入力画面に戻り、入力内容を確認してください。", "Go back and check your details."),
            }[error]}</p>
            {error === "delivery" && addressLink}
          </div>
        )}
        {!error && unavailableNotice}
        {deliveryAvailable && <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">
          {l("送信すると、内容はメール配信サービスを通じて運営者に届きます。", "We use an email delivery service to send your inquiry to the operator.")}{" "}
          <Link href="/privacy" className="font-bold underline">{l("プライバシーポリシー", "Privacy policy")}</Link>
        </p>}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
          <button type="button" onClick={() => setReview(false)} disabled={sending} className={secondary}>{l("入力に戻る", "Back to editing")}</button>
          <button type="button" onClick={send} disabled={sending} className={primary}>{sending ? l("送信中…", "Sending…") : l("送信する", "Send inquiry")}</button>
        </div>
      </section>
    );
  }

  return (
    <form id="inquiry-form" onSubmit={reviewInput} className="space-y-5">
      {unavailableNotice}
      <fieldset disabled={!ready} className={card}>
        <legend className="px-2 text-lg font-black">{l("ご用件", "Reason for contacting us")}</legend>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {inquiryCategories.filter(isPublicInquiryCategory).map((category) => (
            <label key={category} className="flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border border-slate-300 p-3 font-bold leading-5 has-checked:border-emerald-700 has-checked:bg-emerald-50 has-checked:text-emerald-950 has-focus-visible:outline-2 has-focus-visible:outline-emerald-700 dark:border-slate-600">
              <input type="radio" name="category" value={category} checked={draft.category === category}
                className="size-5 shrink-0 accent-emerald-700"
                onChange={() => selectCategory(category)} />
              {inquiryLabels[category][lang]}
            </label>
          ))}
        </div>
      </fieldset>
      {draft.category && (
        <fieldset disabled={!ready} className={card + " space-y-5"}>
          <legend className="px-2 text-lg font-black">{l("お問い合わせ内容", "Your inquiry")}</legend>
          <div className="text-sm leading-6 text-slate-600 dark:text-slate-300">
            <p>{l("入力内容はこのブラウザに一時保存されます。共有端末では、入力を中断する前に使った下書きごとに「下書きを消去」を選んでください。", "Drafts are saved temporarily in this browser. On a shared device, clear each draft before leaving.")}</p>
            <Link href="/privacy#collection" prefetch={false} className="font-bold underline">{l("入力情報と下書きの取り扱い", "How we handle your information and drafts")}</Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">{fieldInput("name", true)}{fieldInput("email", true)}</div>
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label id="inquiry-message-label" htmlFor="inquiry-message" className="text-sm font-bold">{l("内容", "Message")}</label>
              <button type="button" onClick={showExample} disabled={draft.message.length > inquiryFieldLimits.message - l(...examples[draft.category]).length - 2}
                className="min-h-11 px-2 text-sm font-bold text-emerald-800 underline underline-offset-4 disabled:opacity-50 dark:text-emerald-300">
                {draft.message ? l("例文を追記", "Append example") : l("例文を入れる", "Insert example")}
              </button>
            </div>
            <TextareaWithVoice id="inquiry-message" name="message" required rows={6} maxLength={inquiryFieldLimits.message}
              voiceLabel={l("内容", "Message")} voiceLabelId="inquiry-message-label" value={draft.message}
              onChange={(event) => update("message", event.target.value.slice(0, inquiryFieldLimits.message))} className={inputClass} />
          </div>
          {(fields.length > 1 || draft.theme) && <div className="grid gap-4 sm:grid-cols-2">{fields.map((field) => fieldInput(field))}</div>}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="inquiry-website">Website</label>
            <input id="inquiry-website" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} />
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300">{l("第三者の個人情報、現場の機密、認証情報は入力しないでください。", "Leave out other people's personal information, site secrets and credentials.")}</p>
          {validation && <p role="alert" className="text-sm font-bold text-red-800 dark:text-red-300">{validation}</p>}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button type="button" onClick={reset} className="min-h-11 text-sm font-bold text-slate-600 underline dark:text-slate-300">{l("下書きを消去", "Clear draft")}</button>
            <button type="submit" className={primary}>{l("内容を確認する", "Review inquiry")}<ArrowRight aria-hidden="true" className="size-4" /></button>
          </div>
        </fieldset>
      )}
    </form>
  );
}
