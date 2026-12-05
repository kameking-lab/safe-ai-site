import { copyFile, mkdir } from "node:fs/promises";

const source = new URL(".", import.meta.resolve("@mediapipe/tasks-vision"));
const target = new URL("../public/mediapipe/", import.meta.url);
await mkdir(target, { recursive: true });
for (const file of [
  "vision_bundle.mjs",
  "wasm/vision_wasm_module_internal.js",
  "wasm/vision_wasm_module_internal.wasm",
  "NOTICE",
]) {
  await copyFile(new URL(file, source), new URL(file.split("/").pop(), target));
}
