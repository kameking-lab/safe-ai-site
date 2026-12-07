
import "server-only";
import { getAutomationMailRecipients } from "@/lib/automation-consult/mail-draft";
import { externalCredentialedServicesAllowed } from "@/lib/server/deployment-safety";

const MAILBOX = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;
const HEADER_CONTROLS = /[\u0000-\u001f\u007f]/;

function plainAddress(value: string): boolean {
  return value.length <= 254 && !HEADER_CONTROLS.test(value) && MAILBOX.test(value);
}

export function getInquiryMailFallback(env: NodeJS.ProcessEnv = process.env) {
  const address = env.INQUIRY_PUBLIC_EMAIL?.trim() ?? "";
  return plainAddress(address) ? address : getAutomationMailRecipients(env)?.to ?? null;
}

export function getInquiryDelivery(env: NodeJS.ProcessEnv = process.env) {
  const to = env.INQUIRY_INBOX?.trim() ?? "";
  const from = env.NOTIFY_FROM?.trim() ?? "";
  const displayMailbox = from.match(/^[^<>]{1,100}<([^<>]+)>$/);
  if (
    !externalCredentialedServicesAllowed(env) ||
    !env.RESEND_API_KEY?.trim() ||
    !plainAddress(to) ||
    from.length > 254 ||
    HEADER_CONTROLS.test(from) ||
    !plainAddress(displayMailbox?.[1]?.trim() ?? from)
  ) {
    return null;
  }
  return { to, from };
}
