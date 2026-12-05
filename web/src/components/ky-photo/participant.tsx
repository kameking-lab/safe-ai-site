"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { jpegData, readPhoto } from "@/lib/ky/photo-image";
import type { PhotoParticipant } from "@/lib/ky/photo-ky";

export function ParticipantInput({
  onAdd,
}: {
  onAdd: (p: PhotoParticipant) => void;
}) {
  const [name, setName] = useState(""),
    [kind, setKind] = useState<"sign" | "face">("sign");
  const [image, setImage] = useState(""),
    [error, setError] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null),
    drawing = useRef(false),
    version = useRef(0);
  function clear() {
    ++version.current;
    setImage("");
    setError("");
    if (canvas.current) {
      const c = canvas.current;
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, c.width, c.height);
    }
  }
  function point(e: React.PointerEvent<HTMLCanvasElement>) {
    const c = e.currentTarget,
      r = c.getBoundingClientRect();
    return [
      ((e.clientX - r.left) * c.width) / r.width,
      ((e.clientY - r.top) * c.height) / r.height,
    ] as const;
  }
  return (
    <div className="pk-box">
      <label>
        参加者の名前
        <input
          maxLength={40}
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="off"
        />
      </label>
      <div className="pk-row">
        {(["sign", "face"] as const).map((mode) => (
          <button
            className="ui-press"
            key={mode}
            type="button"
            aria-pressed={kind === mode}
            onClick={() => {
              clear();
              setKind(mode);
            }}
          >
            {mode === "sign" ? "手書きサイン" : "顔写真"}
          </button>
        ))}
      </div>
      {kind === "sign" ? (
        <>
          <canvas
            className="sign-pad"
            aria-label="手書きサイン欄"
            width={600}
            height={190}
            ref={canvas}
            onPointerDown={(e) => {
              const c = e.currentTarget,
                ctx = c.getContext("2d")!;
              if (!image) {
                ctx.fillStyle = "white";
                ctx.fillRect(0, 0, c.width, c.height);
              }
              c.setPointerCapture(e.pointerId);
              drawing.current = true;
              ctx.strokeStyle = "#183830";
              ctx.lineCap = "round";
              ctx.lineWidth = 5;
              ctx.beginPath();
              ctx.moveTo(...point(e));
            }}
            onPointerMove={(e) => {
              if (!drawing.current) return;
              const ctx = e.currentTarget.getContext("2d")!;
              ctx.lineTo(...point(e));
              ctx.stroke();
              setImage("ink");
            }}
            onPointerUp={() => {
              drawing.current = false;
            }}
            onPointerCancel={() => {
              drawing.current = false;
            }}
          />
          <button className="ui-press" type="button" onClick={clear}>
            書き直す
          </button>
        </>
      ) : (
        <label>
          参加者の顔写真
          <input
            type="file"
            accept="image/*"
            capture="user"
            onChange={async (e) => {
              const f = e.target.files?.[0],
                op = ++version.current;
              setImage("");
              if (!f) return;
              try {
                const data = jpegData(await readPhoto(f, 320));
                if (op === version.current) setImage(data);
              } catch {
                if (op === version.current)
                  setError("顔写真を開けませんでした。");
              }
            }}
          />
          {image && (
            <Image
              unoptimized
              width={320}
              height={180}
              alt="参加者の顔写真"
              className="pk-avatar"
              src={image}
            />
          )}
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      <button
        className="ui-press"
        type="button"
        disabled={!name.trim() || !image}
        onClick={() => {
          onAdd({
            name: name.trim(),
            kind,
            image: kind === "sign" ? jpegData(canvas.current!) : image,
          });
          clear();
          setName("");
        }}
      >
        この参加者を追加
      </button>
    </div>
  );
}
