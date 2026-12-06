import { buildPdfFromJpegPages } from "./pdf-export";
import { loadPhoto, placeText } from "./photo-image";
import {
  blank,
  decisionLine,
  markOf,
  scoreLine,
  skippedNote,
  skippedTitle,
  type PhotoRecord,
} from "./photo-ky";

async function sheets(r: PhotoRecord) {
  const [site, people] = await Promise.all([
    r.photo ? loadPhoto(r.photo) : null,
    Promise.all(
      r.participants.map(async (p) => ({
        ...p,
        img: p.image ? await loadPhoto(p.image) : null,
      })),
    ),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = 1240;
  canvas.height = 1754;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  function line(
    s: string,
    x: number,
    y: number,
    size = 30,
    bold = false,
    max = 1112,
  ) {
    ctx.fillStyle = "#172d29";
    ctx.font = (bold ? "bold " : "") + size + 'px "Yu Gothic", sans-serif';
    ctx.fillText(s, x, y, max);
  }
  function fit(
    img: HTMLImageElement,
    x: number,
    y: number,
    w: number,
    h: number,
  ) {
    const k = Math.min(w / img.width, h / img.height);
    ctx.drawImage(
      img,
      x + (w - img.width * k) / 2,
      y + (h - img.height * k) / 2,
      img.width * k,
      img.height * k,
    );
  }
  line("危険予知活動（KY）記録", 64, 104, 54, true);
  const weather = r.weather === "未確認" ? "天気 未確認" : r.weather;
  // The place gets its own line so a long address is shortened, not squashed.
  line(
    r.workDate + "　" + weather + (r.leader ? "　職長 " + r.leader : ""),
    64,
    160,
    28,
  );
  line(placeText(r.areaLabel), 64, 200, 28);
  line("作業　" + r.work, 64, 246, 35, true);
  const skipped = r.skipped ?? [];
  // 選ばなかった重大な候補の欄の分だけ、写真を小さくする。
  const skippedHeight = skipped.length ? 84 + 38 * skipped.length : 0;
  const photoHeight = site
    ? Math.max(200, (people.length <= 12 ? 424 : 260) - skippedHeight)
    : 0;
  if (site) fit(site, 64, 267, 1112, photoHeight);
  let y = 325 + photoHeight;
  for (const [i, h] of r.items.entries()) {
    ctx.fillStyle = "#edf4ef";
    ctx.fillRect(64, y - 40, 1112, 152);
    const mark = markOf(h, r.sample);
    line(i + 1 + "　" + h.hazard, 82, y, 34, true, mark ? 990 : 1076);
    if (mark) line(mark, 1090, y, 22, true, 70);
    line("対策　" + (h.measure || blank), 82, y + 53, 30, false, 1076);
    line(scoreLine(h), 82, y + 95, 26);
    y += 174;
  }
  if (skipped.length) {
    line(skippedTitle, 64, y, 28, true);
    y += 40;
    for (const h of skipped) {
      line("・" + h.hazard + "　→ " + h.measure, 82, y, 24, false, 1094);
      y += 38;
    }
    line(skippedNote, 82, y - 4, 22);
    y += 44;
  }
  if (r.goal) {
    line("今日の行動目標　" + r.goal, 64, y + 2, 32, true);
    y += 58;
  }
  line("参加確認", 64, y + 2, 34, true);
  y += 27;
  const remaining = 1640 - y;
  const columns = Math.max(
    4,
    Math.ceil(Math.sqrt((people.length * 1112) / (remaining * 1.8))),
  );
  const width = 1112 / columns,
    height = Math.min(156, remaining / Math.ceil(people.length / columns));
  people.forEach((p, i) => {
    const x = 64 + (i % columns) * width,
      top = y + Math.floor(i / columns) * height;
    if (p.img) fit(p.img, x, top, width - 8, height * 0.72);
    line(
      p.name,
      x,
      top + height * 0.93,
      Math.min(26, height * 0.22),
      false,
      width - 8,
    );
  });
  line(
    "作成　" +
      new Date(r.createdAt).toLocaleString("ja-JP", {
        timeZone: "Asia/Tokyo",
      }) +
      " JST",
    64,
    1690,
    24,
  );
  const decided = decisionLine(r);
  if (decided) line(decided, 64, 1728, 22);
  return [canvas];
}
export async function photoPdfPages(r: PhotoRecord) {
  return (await sheets(r)).map((c) =>
    c.toDataURL("image/jpeg", 0.78).slice(23),
  );
}
export async function exportPhoto(r: PhotoRecord, print = false) {
  const pages = await sheets(r);
  if (print) {
    const frame = document.createElement("iframe");
    frame.style.cssText =
      "position:fixed;width:1px;height:1px;border:0;bottom:0";
    document.body.append(frame);
    const doc = frame.contentDocument!,
      win = frame.contentWindow!;
    doc.head.innerHTML =
      "<style>@page{size:A4;margin:0}body{margin:0}img{display:block;width:210mm;height:297mm;break-after:page}img:last-child{break-after:auto}</style>";
    try {
      for (const canvas of pages) {
        const img = doc.createElement("img");
        img.src = canvas.toDataURL("image/jpeg", 0.9);
        doc.body.append(img);
        await img.decode();
      }
      win.addEventListener("afterprint", () => frame.remove(), { once: true });
      win.focus();
      win.print();
    } catch (e) {
      frame.remove();
      throw e;
    }
    return;
  }
  download(pages.map(jpegPage), "KY_" + r.workDate + ".pdf");
}
export async function sharePhoto(record: PhotoRecord) {
  const pages = (await sheets(record)).map(jpegPage);
  const bytes = buildPdfFromJpegPages(pages);
  const name = "KY_" + record.workDate + ".pdf";
  const file = new File([Uint8Array.from(bytes).buffer], name, { type: "application/pdf" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "危険予知活動（KY）記録" });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
  }
  download(pages, name);
}

function jpegPage(c: HTMLCanvasElement) {
  return {
    width: c.width,
    height: c.height,
    bytes: Uint8Array.from(
      atob(c.toDataURL("image/jpeg", 0.92).split(",")[1]),
      (s) => s.charCodeAt(0),
    ),
  };
}
function download(pages: ReturnType<typeof jpegPage>[], name: string) {
  const bytes = buildPdfFromJpegPages(pages);
  const url = URL.createObjectURL(
    new Blob([Uint8Array.from(bytes).buffer], { type: "application/pdf" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
/** 期間の記録を1つのPDFにまとめる（写真・サイン込み、1記録1ページ、古い順）。 */
export async function exportPhotoPeriod(
  records: PhotoRecord[],
  from: string,
  to: string,
) {
  const pages: ReturnType<typeof jpegPage>[] = [];
  // 1枚ずつJPEGにして、大きな画面の絵を溜めない。
  for (const r of records) for (const c of await sheets(r)) pages.push(jpegPage(c));
  download(pages, "写真KY_" + from + "_" + to + ".pdf");
}
