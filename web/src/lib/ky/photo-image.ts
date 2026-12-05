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
  for (const quality of [0.87, 0.72, 0.55, 0.4]) {
    const data = canvas.toDataURL("image/jpeg", quality);
    if (
      data.startsWith("data:image/jpeg;base64,") &&
      (data.length - 23) * 0.75 <= PHOTO_BYTES
    )
      return data;
  }
  throw new Error("写真のサイズを小さくしてください。");
}
export async function readPhoto(file: File, longEdge = 1280) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadPhoto(url);
    return redrawImage(img, img.naturalWidth, img.naturalHeight, longEdge);
  } finally {
    URL.revokeObjectURL(url);
  }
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
