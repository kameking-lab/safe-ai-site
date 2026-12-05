/**
 * 上から短く知らせる通知。`toast("端末に保存しました")` と呼ぶだけで使える。
 * 置き場所は最初の1回で body に作るので、レイアウト側の準備は要らない。
 * 見た目と動きは app/ui-motion.css の ui-toast。
 */
export type ToastTone = "done" | "error";

const VISIBLE_MS = 2400;
const LEAVE_MS = 200;

let host: HTMLDivElement | null = null;
let leaveTimer: number | undefined;
let removeTimer: number | undefined;

function getHost(): HTMLDivElement {
  if (host?.isConnected) return host;
  host = document.createElement("div");
  host.className = "ui-toaster";
  host.setAttribute("role", "status");
  host.setAttribute("aria-live", "polite");
  document.body.append(host);
  return host;
}

function doneIcon(): SVGSVGElement {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("class", "ui-check");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "20");
  svg.setAttribute("height", "20");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "3");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", "M5 12.5l4.5 4.5L19 7.5");
  svg.append(path);
  return svg;
}

export function toast(message: string, tone: ToastTone = "done"): void {
  if (typeof document === "undefined") return;
  const target = getHost();
  window.clearTimeout(leaveTimer);
  window.clearTimeout(removeTimer);

  const item = document.createElement("div");
  item.className = "ui-toast";
  item.dataset.tone = tone;
  if (tone === "done") item.append(doneIcon());
  const text = document.createElement("span");
  text.textContent = message;
  item.append(text);
  // 続けて押されても積み上げず、最後の1件だけを出す。
  target.replaceChildren(item);

  leaveTimer = window.setTimeout(() => {
    item.dataset.leaving = "";
    removeTimer = window.setTimeout(() => item.remove(), LEAVE_MS);
  }, VISIBLE_MS);
}
