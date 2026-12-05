import { PHOTO_BYTES } from "./photo-ky";

export async function loadPhoto(src: string) {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = src;
  await img.decode();
  return img;
}
export function redrawImage(
  image: CanvasImageSource,
  width: number,
  height: number,
  longEdge = 1280,
) {
  const factor = Math.min(1, longEdge / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * factor));
  canvas.height = Math.max(1, Math.round(height * factor));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("写真を開けません。");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}
export function jpegData(canvas: HTMLCanvasElement) {
  // JPEG は透明を持てず、透明な所が黒くなる（サインの余白が黒い四角になる）。白の上に描き直してから書き出す。
  let source = canvas;
  if (typeof document !== "undefined" && canvas.width > 0 && canvas.height > 0) {
    const flat = document.createElement("canvas");
    flat.width = canvas.width;
    flat.height = canvas.height;
    const ctx = flat.getContext("2d");
    try {
      if (ctx) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, flat.width, flat.height);
        ctx.drawImage(canvas, 0, 0);
        source = flat;
      }
    } catch {
      source = canvas; // 描き直せない環境では、そのまま書き出す
    }
  }
  for (const quality of [0.87, 0.72, 0.55, 0.4]) {
    let data = source.toDataURL("image/jpeg", quality);
    if (!data.startsWith("data:image/jpeg;base64,") && source !== canvas) data = canvas.toDataURL("image/jpeg", quality);
    if (
      data.startsWith("data:image/jpeg;base64,") &&
      (data.length - 23) * 0.75 <= PHOTO_BYTES
    )
      return data;
  }
  throw new Error("写真のサイズを小さくしてください。");
}
export const heicMessage =
  "HEIC写真は開けませんでした。JPEGで撮り直してください";
export async function readPhoto(file: File, longEdge = 1280) {
  const heic =
    /hei[cf]$/i.test(file.type) || /\.hei[cf]$/i.test(file.name ?? "");
  try {
    // Decode large photos already shrunk so phones do not run out of memory.
    if (typeof createImageBitmap === "function" && file.size > 2_000_000) {
      try {
        const bitmap = await createImageBitmap(file, {
          resizeWidth: longEdge,
          resizeQuality: "high",
          imageOrientation: "from-image",
        });
        try {
          return redrawImage(bitmap, bitmap.width, bitmap.height, longEdge);
        } finally {
          bitmap.close();
        }
      } catch {}
    }
    const url = URL.createObjectURL(file);
    try {
      const img = await loadPhoto(url);
      return redrawImage(img, img.naturalWidth, img.naturalHeight, longEdge);
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch (e) {
    if (heic) throw new Error(heicMessage);
    throw e;
  }
}
/** The place label shown on screen and printed on the PDF. */
export function placeText(label: string, limit = 30) {
  const chars = [...label.trim()];
  return chars.length > limit
    ? chars.slice(0, limit - 1).join("") + "…"
    : chars.join("");
}
const faceFiles = [
  "photo-face-worker.mjs",
  "vision_bundle.mjs",
  "vision_wasm_module_internal.js",
  "vision_wasm_module_internal.wasm",
  "blaze_face_short_range.tflite",
];
let prefetched = false;
/** Warm the browser cache for the face detector while the user frames a photo. */
export function prefetchFaceModel() {
  if (prefetched || typeof fetch !== "function") return;
  const connection = (
    navigator as Navigator & { connection?: { saveData?: boolean } }
  ).connection;
  if (connection?.saveData) return;
  prefetched = true;
  for (const f of faceFiles)
    fetch("/mediapipe/" + f, { priority: "low" } as RequestInit).catch(() => {
      prefetched = false;
    });
}
// Pixelate from a low-resolution copy, including on Safari without canvas filter support.
export function obscure(
  canvas: HTMLCanvasElement,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const left = Math.max(0, Math.floor(x)),
    top = Math.max(0, Math.floor(y));
  const w = Math.min(canvas.width - left, Math.ceil(x + width) - left),
    h = Math.min(canvas.height - top, Math.ceil(y + height) - top);
  if (w < 1 || h < 1) return;
  const tile = document.createElement("canvas");
  tile.width = Math.min(5, w);
  tile.height = Math.min(5, h);
  const small = tile.getContext("2d")!,
    ctx = canvas.getContext("2d")!;
  small.drawImage(canvas, left, top, w, h, 0, 0, tile.width, tile.height);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(tile, left, top, w, h);
  ctx.restore();
}
export async function maskFaces(canvas: HTMLCanvasElement) {
  // A same-origin module worker loads the packaged Wasm without the page's script context.
  const bitmap = await createImageBitmap(canvas);
  const worker = new Worker("/mediapipe/photo-face-worker.mjs", {
    type: "module",
  });
  type Box = {
    originX: number;
    originY: number;
    width: number;
    height: number;
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const boxes = await new Promise<Box[]>((resolve, reject) => {
      timer = setTimeout(
        () => reject(new Error("顔を確認できませんでした。")),
        30000,
      );
      worker.onerror = () =>
        reject(new Error("顔検出を起動できませんでした。"));
      worker.onmessage = (e) =>
        Array.isArray(e.data?.boxes)
          ? resolve(e.data.boxes)
          : reject(new Error("顔を確認できませんでした。"));
      worker.postMessage(bitmap, [bitmap]);
    });
    for (const b of boxes)
      obscure(
        canvas,
        b.originX - b.width * 0.2,
        b.originY - b.height * 0.3,
        b.width * 1.4,
        b.height * 1.6,
      );
    return boxes.length;
  } finally {
    clearTimeout(timer);
    worker.terminate();
    bitmap.close();
  }
}
