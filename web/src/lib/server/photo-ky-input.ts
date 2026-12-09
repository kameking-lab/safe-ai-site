import sharp from "sharp";
import { PHOTO_BYTES } from "@/lib/ky/photo-ky";

// Reject oversize streams even when the client omits Content-Length.
export async function photoJson(
  request: Request,
  limit: number,
): Promise<unknown> {
  if (Number(request.headers.get("content-length")) > limit)
    throw new RangeError();
  const reader = request.body?.getReader();
  if (!reader) throw new SyntaxError();
  let length = 0;
  const chunks: Uint8Array[] = [];
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.length;
      if (length > limit) {
        await reader.cancel();
        throw new RangeError();
      }
      chunks.push(value);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } finally {
    reader.releaseLock();
  }
}
export async function cleanJpeg(
  value: unknown,
  maxBytes = PHOTO_BYTES,
  maxEdge = 1280,
) {
  if (
    typeof value !== "string" ||
    value.length > 4 * Math.ceil(maxBytes / 3) ||
    !value.startsWith("/9j/") ||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(value)
  )
    throw new TypeError();
  const bytes = Buffer.from(value, "base64");
  if (bytes.length > maxBytes || bytes.toString("base64") !== value)
    throw new TypeError();
  const img = sharp(bytes, {
    limitInputPixels: maxEdge * maxEdge,
    failOn: "warning",
  });
  const meta = await img.metadata();
  if (meta.format !== "jpeg" || Math.max(meta.width, meta.height) > maxEdge)
    throw new TypeError();
  return img.jpeg({ quality: 88 }).toBuffer();
}
