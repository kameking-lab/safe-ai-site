"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import styles from "./share-buttons.module.css";
import { usePathname } from "next/navigation";
import { Share2 } from "lucide-react";

function ShareOptionsUnavailable() {
  return (
    <p role="alert">
      シェア先を読み込めませんでした。ブラウザのアドレス欄からURLをコピーするか、ページを再読み込みしてください。
    </p>
  );
}

const ShareOptions = dynamic<ShareButtonsProps>(
  () => import("./share-options").catch(() => ({ default: ShareOptionsUnavailable })),
  { loading: () => <p role="status">シェア先を読み込み中…</p> },
);

export type ShareButtonsProps = {
  /** シェア対象のテキスト（記事タイトル・AI応答要約・KY結果サマリー等） */
  title?: string;
  /** 機能別シェア時に追加する文脈ハッシュタグ（例: ["AI応答", "労働安全"]） */
  hashtags?: string[];
  /** 画面右下に固定表示するか（true=固定バー、false=インライン） */
  fixed?: boolean;
};

export function ShareButtons({ fixed = true, ...props }: ShareButtonsProps) {
  const pathname = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  if (!fixed) {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
        <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
          <Share2 className="h-3.5 w-3.5" /> シェア
        </p>
        <ShareOptions {...props} fixed={false} />
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          dialog.current?.showModal();
          setOpen(true);
        }}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="シェアメニューを開く"
        className={`${styles.trigger} fixed z-30 flex items-center justify-center rounded-full bg-emerald-700 text-white shadow-lg transition hover:bg-emerald-800 sm:right-6 sm:h-12 sm:w-12 ${pathname === "/" ? "right-0 h-11 w-11" : "right-4 h-12 w-12"}`}
      >
        <Share2 className="h-5 w-5" />
      </button>
      <dialog
        ref={dialog}
        aria-label="シェアメニュー"
        onClose={() => setOpen(false)}
        className={`${styles.dialog} rounded-2xl bg-white p-4 text-slate-900 shadow-2xl`}
      >
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-bold">シェアして応援する</p>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label="閉じる"
            className="size-12 shrink-0 rounded-full text-slate-700 hover:bg-slate-100"
          >
            ✕
          </button>
        </div>
        {open && <ShareOptions {...props} fixed />}
      </dialog>
    </>
  );
}
