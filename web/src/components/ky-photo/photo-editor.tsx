"use client";
import { Camera, ImagePlus, ScanFace } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  heicMessage,
  jpegData,
  loadPhoto,
  maskFaces,
  obscure,
  prefetchFaceModel,
  readPhoto,
  redrawImage,
} from "@/lib/ky/photo-image";

/**
 * `faces` is the number of faces blurred automatically, `null` when automatic
 * blurring failed, and omitted when the count is unchanged (strokes, restore).
 */
export type PhotoReady = (url: string, faces?: number | null) => void;

export function PhotoEditor({
  sample,
  initial,
  onReady,
  onBusy,
}: {
  sample: boolean;
  initial: string;
  onReady: PhotoReady;
  onBusy: (busy: boolean) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const initialRef = useRef(initial);
  const [notice, setNotice] = useState("");
  const [visible, setVisible] = useState(false);
  const [blurring, setBlurring] = useState(false);
  const run = useRef({ generation: 0, preparing: false });
  const last = useRef<{ x: number; y: number } | null>(null);
  async function prepare(file?: File) {
    const generation = ++run.current.generation;
    run.current.preparing = true;
    setVisible(false);
    setBlurring(false);
    onReady("");
    onBusy(true);
    setNotice("写真を準備中…");
    try {
      let canvas: HTMLCanvasElement;
      let faces: number | null | undefined;
      if (file) {
        canvas = await readPhoto(file);
        // Keep the photo when detection fails; the user blurs by hand instead.
        faces = await maskFaces(canvas).catch(() => null);
      } else {
        // The bundled sample is pre-approved, and a restored photo is already blurred.
        const img = await loadPhoto(
          initialRef.current || "/ky-photo/sample.webp",
        );
        canvas = redrawImage(img, img.width, img.height);
        if (!initialRef.current) faces = 0;
      }
      if (run.current.generation !== generation || !ref.current) return;
      ref.current.width = canvas.width;
      ref.current.height = canvas.height;
      ref.current.getContext("2d")!.drawImage(canvas, 0, 0);
      onReady(jpegData(canvas), faces);
      setVisible(true);
      setBlurring(faces === null);
      setNotice("");
    } catch (e) {
      if (run.current.generation === generation)
        setNotice(
          e instanceof Error && e.message === heicMessage
            ? heicMessage
            : "写真を準備できませんでした。別の写真でお試しください。",
        );
    } finally {
      if (run.current.generation === generation) {
        run.current.preparing = false;
        onBusy(false);
      }
    }
  }
  useEffect(() => {
    const current = run.current;
    if (sample || initialRef.current) void prepare();
    return () => {
      ++current.generation;
      // Never leave the page locked when the step changes mid-preparation.
      if (current.preparing) onBusy(false);
      current.preparing = false;
    };
    // A mounted editor owns its canvas until leaving this step.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  function draw(e: React.PointerEvent<HTMLCanvasElement>) {
    const c = e.currentTarget,
      rect = c.getBoundingClientRect();
    const x = ((e.clientX - rect.left) * c.width) / rect.width,
      y = ((e.clientY - rect.top) * c.height) / rect.height;
    const size = (42 * c.width) / rect.width,
      from = last.current ?? { x, y };
    const n = Math.max(
      1,
      Math.ceil(Math.hypot(x - from.x, y - from.y) / (size / 3)),
    );
    for (let i = 1; i <= n; i++)
      obscure(
        c,
        from.x + ((x - from.x) * i) / n - size / 2,
        from.y + ((y - from.y) * i) / n - size / 2,
        size,
        size,
      );
    last.current = { x, y };
  }
  function end() {
    if (last.current && ref.current) onReady(jpegData(ref.current));
    last.current = null;
  }
  return (
    <>
      {!sample && !visible && (
        <div className="pk-row pk-pickers">
          {["写真を撮る", "写真を選ぶ"].map((label, index) => (
            <label
              key={label}
              className={`ui-press pk-picker ${index === 0 ? "pk-primary" : ""}`}
              // 顔ぼかしのモデルは写真を選ぼうとした時点で先読みする（ページを開いただけでは読まない）。
              onPointerDown={prefetchFaceModel}
              onFocus={prefetchFaceModel}
            >
              {index === 0 ? <Camera size={22} /> : <ImagePlus size={16} />}
              {label}
              <input
                type="file"
                accept="image/*"
                capture={index === 0 ? "environment" : undefined}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (f) void prepare(f);
                }}
              />
            </label>
          ))}
        </div>
      )}
      <div className="pk-image" hidden={!visible}>
        <canvas
          ref={ref}
          hidden={!visible}
          aria-label="写真の手動ぼかし"
          className="photo-mask"
          data-blurring={blurring}
          onPointerDown={(e) => {
            if (!blurring) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            draw(e);
          }}
          onPointerMove={(e) => {
            if (last.current) draw(e);
          }}
          onPointerUp={end}
          onPointerCancel={end}
        />
        <div className="pk-image-tools">
          <button
            type="button"
            className="ui-press"
            aria-pressed={blurring}
            onClick={() => setBlurring(!blurring)}
          >
            <ScanFace size={16} />
            ぼかす
          </button>
          {!sample && (
            <button
              type="button"
              className="ui-press"
              onClick={() => {
                setVisible(false);
                setBlurring(false);
                setNotice("");
                onReady("");
              }}
            >
              外す
            </button>
          )}
        </div>
      </div>
      {notice && <small role="status">{notice}</small>}
    </>
  );
}
