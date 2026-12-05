// @vitest-environment node
import { it, expect, vi } from "vitest";
import { createCanvas, Image, loadImage } from "@napi-rs/canvas";
import sharp from "sharp";
import { jpegData, redrawImage } from "./photo-image";
import { photoPdfPages } from "./photo-pdf";
import { sampleHazards } from "./photo-sample";
import { cleanJpeg } from "@/lib/server/photo-ky-input";

it("redraws a geotag-capable EXIF-bearing JPEG as a smaller JPEG with no EXIF", async () => {
  const original = await sharp({
    create: { width: 1920, height: 1080, channels: 3, background: "#457862" },
  })
    .withExif({ IFD0: { Artist: "synthetic-marker" } })
    .jpeg()
    .toBuffer();
  expect((await sharp(original).metadata()).exif).toBeTruthy();
  vi.stubGlobal("document", { createElement: () => createCanvas(1, 1) });
  try {
    const img = await loadImage(original);
    const data = jpegData(
      redrawImage(img as unknown as CanvasImageSource, img.width, img.height),
    );
    const meta = await sharp(Buffer.from(data.slice(23), "base64")).metadata();
    expect([meta.width, meta.height, meta.format, meta.exif]).toEqual([
      1280,
      720,
      "jpeg",
      undefined,
    ]);
  } finally {
    vi.unstubAllGlobals();
  }
});
it("also strips metadata at the provider boundary and rejects non-JPEG bytes", async () => {
  const original = await sharp({
    create: { width: 20, height: 10, channels: 3, background: "red" },
  })
    .withMetadata()
    .jpeg()
    .toBuffer();
  expect(
    (await sharp(await cleanJpeg(original.toString("base64"))).metadata()).exif,
  ).toBeUndefined();
  await expect(cleanJpeg("bm90LWEtcGljdHVyZQ==")).rejects.toThrow();
});

it("renders an A4 print sheet with the signature when the site has no photograph", async () => {
  vi.stubGlobal("document", { createElement: () => createCanvas(1, 1) });
  vi.stubGlobal("Image", Image);
  try {
    const pad = createCanvas(100, 32);
    pad.getContext("2d").fillRect(4, 8, 80, 4);
    const pages = await photoPdfPages({
      id: "test",
      work: "台車の搬送",
      workDate: "2026-12-05",
      weather: "晴れ",
      areaId: "kanagawa-yokohama",
      areaLabel: "神奈川県 横浜市",
      createdAt: "2026-12-05T00:00:00Z",
      photo: "",
      items: sampleHazards.slice(0, 3),
      participants: [
        { name: "見本", kind: "sign", image: pad.toDataURL("image/jpeg") },
      ],
    });
    expect(pages).toHaveLength(1);
    expect(
      await sharp(Buffer.from(pages[0], "base64")).metadata(),
    ).toMatchObject({
      width: 1240,
      height: 1754,
      format: "jpeg",
    });
  } finally {
    vi.unstubAllGlobals();
  }
});

it("shortens long place labels the same way for screen and PDF", async () => {
  const { placeText } = await import("./photo-image");
  expect(placeText("神奈川県 横浜市")).toBe("神奈川県 横浜市");
  const long = "神奈川県横浜市中区山下町一丁目二番地三号サンプル倉庫第二棟北側";
  expect([...placeText(long)]).toHaveLength(30);
  expect(placeText(long).endsWith("…")).toBe(true);
});
