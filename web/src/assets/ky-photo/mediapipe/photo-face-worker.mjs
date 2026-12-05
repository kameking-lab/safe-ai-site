import { FaceDetector, FilesetResolver } from "./vision_bundle.mjs";

self.onmessage = async ({ data: bitmap }) => {
  let detector;
  try {
    const files = await FilesetResolver.forVisionTasks(
      new URL(".", import.meta.url).href.replace(/\/$/, ""),
      true,
    );
    detector = await FaceDetector.createFromOptions(files, {
      baseOptions: {
        modelAssetPath: new URL(
          "./blaze_face_short_range.tflite",
          import.meta.url,
        ).href,
      },
      runningMode: "IMAGE",
      minDetectionConfidence: 0.58,
    });
    const boxes = [];
    function detect(image, x = 0, y = 0) {
      for (const { boundingBox } of detector.detect(image).detections) {
        if (boundingBox)
          boxes.push({
            ...boundingBox,
            originX: boundingBox.originX + x,
            originY: boundingBox.originY + y,
          });
      }
    }
    detect(bitmap);
    // The short-range model downsamples each input. Overlapping crops also expose
    // smaller faces in a wide site photograph, including faces at a crop edge.
    const tileWidth = Math.min(256, bitmap.width),
      tileHeight = Math.min(256, bitmap.height);
    if (bitmap.width > tileWidth || bitmap.height > tileHeight) {
      for (let y = 0; ; y = Math.min(y + 192, bitmap.height - tileHeight)) {
        for (let x = 0; ; x = Math.min(x + 192, bitmap.width - tileWidth)) {
          const crop = await createImageBitmap(
            bitmap,
            x,
            y,
            tileWidth,
            tileHeight,
          );
          try {
            detect(crop, x, y);
          } finally {
            crop.close();
          }
          if (x + tileWidth === bitmap.width) break;
        }
        if (y + tileHeight === bitmap.height) break;
      }
    }
    self.postMessage({ boxes });
  } catch {
    self.postMessage({ error: true });
  } finally {
    bitmap.close();
    detector?.close();
  }
};
