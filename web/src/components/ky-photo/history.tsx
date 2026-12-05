"use client";
import { useEffect, useState } from "react";
import {
  deleteLocalPhoto,
  getLocalPhoto,
  localPhotos,
} from "@/lib/ky/photo-local";
import type { PhotoRecord } from "@/lib/ky/photo-ky";
import { jstDateTimeParts } from "@/lib/ky/zero-friction-types";

type Entry = {
  id: string;
  label: string;
  date: string;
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
      date: r.work_date,
      pdfOnly: data.pdfOnly,
    })),
    next: data.nextOffset,
  };
}
async function cloudRecord(id: string): Promise<PhotoRecord> {
  const res = await fetch("/api/ky/photo-records?id=" + id, {
    cache: "no-store",
  });
  if (!res.ok || !res.headers.get("content-type")?.includes("application/json"))
    throw new Error();
  return (await res.json()).record;
}
function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
export function PhotoHistory({
  scope,
  cloud,
  pro = false,
  onOpen,
}: {
  scope: string | null;
  cloud: boolean;
  /** Pro は期間を選んでPDFにまとめ、CSVも出せる。 */
  pro?: boolean;
  onOpen: (r: PhotoRecord) => void;
}) {
  const today = jstDateTimeParts().date;
  const [from, setFrom] = useState(today.slice(0, 8) + "01"),
    [to, setTo] = useState(today),
    [exporting, setExporting] = useState(false);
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
        date: r.workDate,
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
        save(await res.blob(), "写真KY_" + e.date + ".pdf");
      } else onOpen((await res.json()).record);
    } catch {
      setMessage("記録を開けませんでした。");
    }
  }
  /** 期間の記録をすべて集める（端末とクラウド、作業日の古い順）。 */
  async function period() {
    const local = rows.filter((e) => e.local && e.date >= from && e.date <= to);
    const found: PhotoRecord[] = [];
    for (const e of local) {
      const r = await getLocalPhoto(scope ?? "sample", e.id);
      if (r) found.push(r);
    }
    if (scope && cloud) {
      const res = await fetch(
        "/api/ky/photo-records?" + new URLSearchParams({ from, to }),
        { cache: "no-store" },
      );
      if (!res.ok) throw new Error();
      const { ids } = (await res.json()) as { ids: string[] };
      for (const id of ids)
        if (!found.some((r) => r.id === id)) found.push(await cloudRecord(id));
    }
    return found.sort(
      (a, b) =>
        a.workDate.localeCompare(b.workDate) ||
        a.createdAt.localeCompare(b.createdAt),
    );
  }
  async function exportPeriod(kind: "pdf" | "csv") {
    setExporting(true);
    setMessage("");
    try {
      const records = await period();
      if (!records.length) {
        setMessage("この期間の記録はありません。");
        return;
      }
      if (kind === "csv") {
        const { photoCsv } = await import("@/lib/ky/photo-csv");
        save(
          new Blob([photoCsv(records)], { type: "text/csv" }),
          "写真KY_" + from + "_" + to + ".csv",
        );
      } else {
        const { exportPhotoPeriod } = await import("@/lib/ky/photo-pdf");
        await exportPhotoPeriod(records, from, to);
      }
    } catch {
      setMessage("まとめて取り出せませんでした。");
    } finally {
      setExporting(false);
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
      {pro && rows.length > 0 && (
        <div className="pk-period" role="group" aria-label="期間でまとめる">
          <input
            type="date"
            aria-label="から"
            value={from}
            max={to}
            onChange={(e) => e.target.value && setFrom(e.target.value)}
          />
          〜
          <input
            type="date"
            aria-label="まで"
            value={to}
            min={from}
            onChange={(e) => e.target.value && setTo(e.target.value)}
          />
          <button
            className="ui-press"
            disabled={exporting}
            onClick={() => void exportPeriod("pdf")}
          >
            PDF
          </button>
          <button
            className="ui-press"
            disabled={exporting}
            onClick={() => void exportPeriod("csv")}
          >
            CSV
          </button>
        </div>
      )}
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
