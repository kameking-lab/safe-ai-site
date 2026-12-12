"use client";

import { useState } from "react";
import styles from "./share-buttons.module.css";
import { usePathname } from "next/navigation";
import { Link2, Check, MessageSquare } from "lucide-react";
import type { ShareButtonsProps } from "./share-buttons";

const SUPPORT_TEMPLATE =
  "安全AIポータルを利用しています。公式一次資料への到達、今日の安全確認、KY・法令・事故・化学物質の実務確認を支援する無料機能があります。AIは補助で、現場条件と公式資料の確認が必要です。";

function buildAbsoluteUrl(pathname: string): string {
  if (typeof window === "undefined") {
    return `https://www.anzen-ai-portal.jp${pathname}`;
  }
  return `${window.location.origin}${pathname}${window.location.search}`;
}

export default function ShareOptions({ title, hashtags, fixed }: ShareButtonsProps) {
  const pathname = usePathname() ?? "/";
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");
  const text = title ? `${title} | 安全AIポータル` : SUPPORT_TEMPLATE;
  const tags = (hashtags ?? ["ANZENAI", "労働安全", "DX"]).map((t) => t.replace(/^#/, ""));
  const url = buildAbsoluteUrl(pathname);
  const tagStr = tags.map((t) => `#${t}`).join(" ");

  const links = {
    x: `https://twitter.com/intent/tweet?text=${encodeURIComponent(`${text} ${tagStr}`)}&url=${encodeURIComponent(url)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
    threads: `https://www.threads.net/intent/post?text=${encodeURIComponent(`${text} ${url}`)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    note: `https://note.com/intent/post?url=${encodeURIComponent(url)}&title=${encodeURIComponent(text)}`,
  } as const;

  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("copied");
    } catch {
      setStatus("error");
    }
  }

  return (
    <>
      <ShareGrid links={links} onCopy={copyUrl} copied={status === "copied"} />
      <p role="status" className="mt-2 text-sm text-slate-800">
        {status === "copied" && "URLをコピーしました。"}
        {status === "error" && "コピーできませんでした。ブラウザのアドレス欄からコピーしてください。"}
      </p>
      {fixed && <p className="mt-3 text-xs text-slate-600">
        共有文の例「{text.slice(0, 60)}{text.length > 60 ? "…" : ""}」
      </p>}
    </>
  );
}

function ShareGrid({
  links,
  onCopy,
  copied,
}: {
  links: Record<"x" | "linkedin" | "threads" | "facebook" | "note", string>;
  onCopy: () => void;
  copied: boolean;
}) {
  const itemClass =
    "flex min-w-0 flex-col items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-2 text-[11px] font-semibold text-slate-700 hover:border-emerald-400 hover:bg-emerald-50";
  return (
    <div className={styles.options}>
      <a href={links.x} target="_blank" rel="noopener noreferrer" className={itemClass} aria-label="X (Twitter) でシェア">
        <span className="flex h-4 w-4 items-center justify-center rounded-sm bg-slate-900 text-[10px] font-extrabold text-white">
          X
        </span>
        X
      </a>
      <a
        href={links.linkedin}
        target="_blank"
        rel="noopener noreferrer"
        className={itemClass}
        aria-label="LinkedIn を開く"
      >
        <span className={`${styles.linkedin} flex h-4 w-4 items-center justify-center rounded-sm text-[8px] font-extrabold text-white`}>
          in
        </span>
        LinkedIn
      </a>
      <a
        href={links.threads}
        target="_blank"
        rel="noopener noreferrer"
        className={itemClass}
        aria-label="Threads でシェア"
      >
        <MessageSquare className="h-4 w-4" /> Threads
      </a>
      <a
        href={links.facebook}
        target="_blank"
        rel="noopener noreferrer"
        className={itemClass}
        aria-label="Facebook を開く"
      >
        <span className={`${styles.facebook} flex h-4 w-4 items-center justify-center rounded-sm text-[10px] font-extrabold text-white`}>
          f
        </span>
        Facebook
      </a>
      <a
        href={links.note}
        target="_blank"
        rel="noopener noreferrer"
        className={itemClass}
        aria-label="note を開く"
      >
        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-700 text-[8px] font-bold text-white">
          n
        </span>
        note
      </a>
      <button type="button" onClick={onCopy} className={itemClass} aria-label={copied ? "コピー済" : "URLをコピー"}>
        {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Link2 className="h-4 w-4" />}
        {copied ? "コピー済" : "URLコピー"}
      </button>
    </div>
  );
}
