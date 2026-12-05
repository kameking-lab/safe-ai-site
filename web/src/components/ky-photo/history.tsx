"use client";
import { useEffect, useState } from "react";
import {
  deleteLocalPhoto,
  getLocalPhoto,
  localPhotos,
} from "@/lib/ky/photo-local";
import type { PhotoRecord } from "@/lib/ky/photo-ky";

type Entry = {
  id: string;
  label: string;
  local?: boolean;
  pdfOnly?: boolean;
};
async function cloudPage(offset: number) {
  const res = await fetch("/api/ky/photo-records?offset=" + offset, {
    cache: "no-store",
  });
  if (res.status === 403) return { entries: [] as Entry[], next: null };
  if (!res.ok) throw new Error();
  const data = (await res.json()) as {
    records: { id: string; work_date: string; area_label: string }[];
    pdfOnly: boolean;
    nextOffset: number | null;
  };
  return {
    entries: data.records.map((r) => ({
      id: r.id,
      label: r.work_date + "　" + r.area_label,
      pdfOnly: data.pdfOnly,
    })),
    next: data.nextOffset,
  };
}
export function PhotoHistory({
  scope,
  cloud,
  onOpen,
}: {
  scope: string | null;
  cloud: boolean;
  onOpen: (r: PhotoRecord) => void;
}) {
  const [rows, setRows] = useState<Entry[]>([]),
    [message, setMessage] = useState(""),
    [confirm, setConfirm] = useState("");
  const [next, setNext] = useState<number | null>(null),
    [loading, setLoading] = useState(false);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const local = await localPhotos(scope ?? "sample").catch(() => {
        if (!cancelled) setMessage("端末の記録を読み込めませんでした。");
        return [];
      });
      const entries: Entry[] = local.map((r) => ({
        id: r.id,
        label: r.workDate + "　" + r.areaLabel,
        local: true,
      }));
      if (scope && cloud) {
        try {
          const page = await cloudPage(0);
          // A record kept locally after a failed upload may also be in the cloud.
          entries.push(
            ...page.entries.filter((c) => !entries.some((l) => l.id === c.id)),
          );
          if (!cancelled) setNext(page.next);
        } catch {
          if (!cancelled) setMessage("クラウドの記録を読み込めませんでした。");
        }
      }
      if (!cancelled) setRows(entries);
    })().catch(() => {
      if (!cancelled) setMessage("保存した記録を読み込めませんでした。");
    });
    return () => {
      cancelled = true;
    };
  }, [scope, cloud]);
  async function open(e: Entry) {
    try {
      if (e.local) {
        const record = await getLocalPhoto(scope ?? "sample", e.id);
        if (!record) throw new Error();
        onOpen(record);
        return;
      }
      const res = await fetch("/api/ky/photo-records?id=" + e.id, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error();
      if (res.headers.get("content-type")?.includes("application/pdf")) {
        const url = URL.createObjectURL(await res.blob());
        const link = document.createElement("a");
        link.href = url;
        link.download = "写真KY_" + e.label.slice(0, 10) + ".pdf";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      } else onOpen((await res.json()).record);
    } catch {
      setMessage("記録を開けませんでした。");
    }
  }
  async function remove(e: Entry) {
    try {
      if (e.local) await deleteLocalPhoto(scope ?? "sample", e.id);
      else if (
        !(await fetch("/api/ky/photo-records?id=" + e.id, { method: "DELETE" }))
          .ok
      )
        throw new Error();
      setRows(rows.filter((r) => r !== e));
      setConfirm("");
    } catch {
      setMessage("削除できませんでした。");
    }
  }
  return (
    <section>
      <h2>保存した記録</h2>
      {!rows.length && <p>記録はありません。</p>}
      {rows.map((e) => (
        <div className="pk-box" key={e.id}>
          <strong>{e.label}</strong>
          <small>{e.local ? "この端末" : "クラウド"}</small>
          <div className="pk-row">
            <button className="ui-press" onClick={() => void open(e)}>
              {e.pdfOnly ? "PDFを取り出す" : "開く"}
            </button>
            {!e.pdfOnly && (
              <button
                className="ui-press"
                onClick={() =>
                  confirm === e.id ? void remove(e) : setConfirm(e.id)
                }
              >
                {confirm === e.id ? "削除を確定" : "削除"}
              </button>
            )}
            {confirm === e.id && (
              <button className="ui-press" onClick={() => setConfirm("")}>
                取り消す
              </button>
            )}
          </div>
        </div>
      ))}
      {next !== null && (
        <button
          className="ui-press"
          disabled={loading}
          onClick={async () => {
            setLoading(true);
            try {
              const page = await cloudPage(next);
              setRows((old) => [
                ...old,
                ...page.entries.filter(
                  (e) => !old.some((item) => item.id === e.id),
                ),
              ]);
              setNext(page.next);
            } catch {
              setMessage("次の記録を読み込めませんでした。");
            } finally {
              setLoading(false);
            }
          }}
        >
          以前の記録を表示
        </button>
      )}
      <p role="status">{message}</p>
    </section>
  );
}
