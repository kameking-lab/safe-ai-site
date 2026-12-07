
import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { hasJsonContentType, isValidAutomationConsultOrigin } from "@/lib/automation-consult/origin";
import {
  fingerprintAutomationConsultInput,
  parseAutomationConsultSubmissionDate,
} from "@/lib/automation-consult/idempotency";
import { getAutomationConsultClientIp } from "@/lib/automation-consult/rate-limit";
import {
  anonymizeAutomationConsultClient,
  getLocalInquiryStateStore,
  resolveAutomationConsultStateStore,
} from "@/lib/automation-consult/state-store";
import { inquirySchema, readInquiryJson } from "@/lib/inquiry/schema";
import { getInquiryDelivery } from "@/lib/inquiry/mail-configuration";
import { inquiryLabels } from "@/lib/inquiry/topics";
import { sendEmailSafe } from "@/lib/external/resend-safe";

const NO_STORE = { "Cache-Control": "no-store" };
const DELIVERY_ERROR = "送信できませんでした。メールで連絡してください。";
const localHashSecret = randomBytes(32).toString("hex");

function errorResponse(status: number, code: string, message: string, headers?: Record<string, string>) {
  return NextResponse.json(
    { ok: false, error: { code, message } },
    { status, headers: { ...NO_STORE, ...headers } },
  );
}

function createReference(date: Date, key: string) {
  const day = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(date).replaceAll("-", "");
  const suffix = createHash("sha256").update(key).digest("hex").slice(0, 12).toUpperCase();
  return "INQ-" + day + "-" + suffix;
}

export async function POST(request: Request) {
  if (!hasJsonContentType(request)) {
    return errorResponse(415, "unsupported_media_type", "JSON形式で送信してください。");
  }
  if (!isValidAutomationConsultOrigin(request)) {
    return errorResponse(403, "invalid_origin", "送信元を確認できませんでした。");
  }

  const raw = await readInquiryJson(request);
  if (!raw.ok) {
    return raw.reason === "payload_too_large"
      ? errorResponse(413, "payload_too_large", "入力内容が長すぎます。")
      : errorResponse(400, "invalid_json", "入力形式を確認してください。");
  }
  const parsed = inquirySchema.safeParse(raw.value);
  if (!parsed.success) {
    return errorResponse(400, "validation_error", "入力内容を確認してください。");
  }

  const key = request.headers.get("idempotency-key");
  const submissionDate = key && parseAutomationConsultSubmissionDate(key);
  if (!key || !submissionDate) {
    return errorResponse(400, "invalid_idempotency_key", "ページを再読み込みしてお試しください。");
  }
  const delivery = getInquiryDelivery();
  if (!delivery) return errorResponse(503, "delivery_not_configured", DELIVERY_ERROR);

  // Continue using the existing shared protection where configured.
  // Installations with only mail configured retain the same per-instance limit.
  const state = process.env.AUTOMATION_CONSULT_STATE_BACKEND?.trim()
    ? resolveAutomationConsultStateStore()
    : { ok: true as const, store: getLocalInquiryStateStore() };
  if (!state.ok) return errorResponse(503, "shared_state_unavailable", DELIVERY_ERROR);

  const store = state.store;
  // Scope idempotency to this form without changing the existing rate bucket.
  const stateKey = "inquiry:" + key;
  const secret = store.backend === "memory" ? localHashSecret : undefined;
  const ip = anonymizeAutomationConsultClient(getAutomationConsultClientIp(request), secret);
  const fingerprint = fingerprintAutomationConsultInput(parsed.data, secret);
  if (!ip || !fingerprint) return errorResponse(503, "shared_state_unavailable", DELIVERY_ERROR);

  try {
    const attempt = await store.beginIdempotency(stateKey, fingerprint);
    if (attempt.state === "conflict") {
      return errorResponse(409, "idempotency_conflict", "入力画面に戻って内容を確認してください。");
    }
    if (attempt.state === "pending") {
      return errorResponse(409, "request_in_progress", "同じ内容を送信中です。少し待ってからお試しください。");
    }
    if (attempt.state === "replay") {
      return NextResponse.json(attempt.response, { headers: NO_STORE });
    }
  } catch {
    return errorResponse(503, "shared_state_unavailable", DELIVERY_ERROR);
  }

  const release = () => store.releaseIdempotency(stateKey, fingerprint).catch(() => undefined);
  const referenceId = createReference(submissionDate, stateKey);
  const body = parsed.data;
  const label = inquiryLabels[body.category].ja;
  try {
    const limit = await store.consumeRateLimit(ip);
    if (!limit.allowed) {
      await release();
      return errorResponse(
        429, "rate_limited", "短時間に複数回の送信がありました。時間をおいてお試しください。",
        { "Retry-After": String(limit.retryAfterSeconds) },
      );
    }

    const fields = [
      ["受付番号", referenceId],
      ["ご用件", label],
      ["お名前", body.name],
      ["メール", body.email],
      ["テーマ", body.theme],
      ["会社名", body.company],
      ["電話", body.phone],
      ["希望時期", body.timing],
      ["人数", body.participants],
      ["地域", body.region],
      ["実施方法", body.format ? { online: "オンライン", visit: "訪問", undecided: "未定" }[body.format] : ""],
      ["予算感", body.budget],
    ];
    const owner = await sendEmailSafe({
      from: delivery.from,
      to: delivery.to,
      tag: "inquiry",
      replyTo: body.email,
      subject: "[安全AIポータル][" + label + "] " + referenceId,
      text: fields.filter(([, value]) => value).map(([name, value]) => name + "： " + value)
        .concat(["", "お問い合わせ内容", body.message]).join("\n"),
      idempotencyKey: "inquiry." + key,
    });
    if (!owner.delivered) {
      await release();
      return errorResponse(
        503,
        owner.reason === "not_configured" ? "delivery_not_configured" : "delivery_failed",
        DELIVERY_ERROR,
      );
    }
  } catch {
    await release();
    return errorResponse(503, "delivery_failed", DELIVERY_ERROR);
  }

  // The operator already has the message. An acknowledgement failure must
  // never ask the visitor to send the same inquiry again.
  const confirmation = delivery.autoReplyEnabled ? await sendEmailSafe({
    from: delivery.from,
    to: body.email,
    tag: "inquiry-confirmation",
    subject: "【安全AIポータル】お問い合わせ受付 " + referenceId,
    text: [
      "安全AIポータルへのお問い合わせを受け付けました。",
      "受付番号： " + referenceId,
      "通常3営業日を目安に、担当者からご連絡します。",
      "",
      "このメールは自動送信です。お心当たりがない場合は破棄してください。",
    ].join("\n"),
    idempotencyKey: "inquiry.confirmation." + key,
  }).catch(() => ({ delivered: false as const })) : null;
  const response = {
    ok: true as const,
    referenceId,
    receivedAt: new Date().toISOString(),
    confirmationSent: confirmation?.delivered === true,
  };
  await store.completeIdempotency(stateKey, fingerprint, response).catch(() => false);
  return NextResponse.json(response, { headers: NO_STORE });
}
