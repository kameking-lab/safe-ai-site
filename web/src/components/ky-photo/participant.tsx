"use client";
import { useEffect, useRef, useState } from "react";
import { Camera, ImagePlus } from "lucide-react";
import { InputWithVoice } from "@/components/voice-input-field";
import { jpegData, readPhoto } from "@/lib/ky/photo-image";
import type { PhotoParticipant } from "@/lib/ky/photo-ky";

function readNames(key: string): string[] {
  try {
    const values: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(values)
      ? [
          ...new Set(
            values.filter(
              (n): n is string =>
                typeof n === "string" && !!n.trim() && n.length <= 40,
            ),
          ),
        ].slice(0, 30)
      : [];
  } catch {
    return [];
  }
}

export function ParticipantInput({
  scope,
  onAdd,
  onPending,
}: {
  scope: string;
  onAdd: (p: PhotoParticipant) => void;
  onPending: (pending: boolean) => void;
}) {
  const storageKey = "ky-photo:names:" + scope;
  const [names, setNames] = useState(() => readNames(storageKey));
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [hasInk, setHasInk] = useState(false);
  const [reading, setReading] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stroke = useRef<number | null>(null);
  const ink = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const generation = useRef(0);
  useEffect(
    () => () => {
      ++generation.current;
      clearTimeout(timer.current);
    },
    [],
  );

  function clear() {
    clearTimeout(timer.current);
    ink.current = false;
    setHasInk(false);
    stroke.current = null;
    if (canvas.current) {
      const c = canvas.current;
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, c.width, c.height);
    }
    onPending(false);
  }
  function add(kind: PhotoParticipant["kind"], image: string) {
    const label = name.trim();
    if (!label) return;
    const latest = [
      label,
      ...readNames(storageKey).filter((n) => n !== label),
    ].slice(0, 30);
    setNames(latest);
    try {
      localStorage.setItem(storageKey, JSON.stringify(latest));
    } catch {}
    onAdd({ name: label, kind, image });
    clear();
    setName("");
    setError("");
  }
  function point(e: React.PointerEvent<HTMLCanvasElement>) {
    const c = e.currentTarget,
      r = c.getBoundingClientRect();
    return [
      ((e.clientX - r.left) * c.width) / r.width,
      ((e.clientY - r.top) * c.height) / r.height,
    ] as const;
  }
  async function face(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = "";
    if (!file || !name.trim()) return;
    const op = ++generation.current;
    onPending(true);
    setReading(true);
    setError("");
    try {
      const data = jpegData(await readPhoto(file, 320));
      if (op === generation.current) add("face", data);
    } catch {
      if (op === generation.current) setError("顔写真を開けませんでした。");
    } finally {
      if (op === generation.current) {
        setReading(false);
        onPending(false);
      }
    }
  }
  return (
    <div className="pk-box">
      {names.length > 0 && (
        <div
          className="pk-names"
          role="group"
          aria-label="以前の名前"
          inert={hasInk || reading}
        >
          {names.map((n) => (
            <button
              key={n}
              type="button"
              className="ui-press"
              aria-pressed={n === name}
              onClick={() => setName(n)}
            >
              {n}
            </button>
          ))}
        </div>
      )}
      <div inert={hasInk || reading}>
        <label htmlFor="ky-person-name">参加者の名前</label>
        <InputWithVoice
          id="ky-person-name"
          voiceLabel="参加者の名前"
          maxLength={40}
          autoComplete="off"
          value={name}
          onChange={(e) => setName(e.target.value.slice(0, 40))}
        />
      </div>
      <label htmlFor="ky-sign">サイン</label>
      <canvas
        id="ky-sign"
        className="sign-pad"
        aria-label="手書きサイン欄"
        aria-disabled={!name.trim() || reading}
        width={600}
        height={190}
        ref={canvas}
        onPointerDown={(e) => {
          if (!name.trim() || reading || stroke.current !== null) return;
          clearTimeout(timer.current);
          const c = e.currentTarget,
            ctx = c.getContext("2d")!;
          if (!ink.current) {
            ctx.fillStyle = "white";
            ctx.fillRect(0, 0, c.width, c.height);
          }
          c.setPointerCapture(e.pointerId);
          stroke.current = e.pointerId;
          setHasInk(true);
          onPending(true);
          ctx.strokeStyle = "#183830";
          ctx.lineCap = "round";
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(...point(e));
        }}
        onPointerMove={(e) => {
          if (stroke.current !== e.pointerId) return;
          const ctx = e.currentTarget.getContext("2d")!;
          ctx.lineTo(...point(e));
          ctx.stroke();
          ink.current = true;
        }}
        onPointerUp={(e) => {
          if (stroke.current !== e.pointerId) return;
          stroke.current = null;
          if (!ink.current) {
            clear();
            return;
          }
          // A brief pen lift between strokes belongs to the same signature.
          timer.current = setTimeout(() => {
            try {
              add("sign", jpegData(canvas.current!));
            } catch {
              clear();
              setError("サインを記録できませんでした。");
            }
          }, 1200);
        }}
        onPointerCancel={clear}
      />
      {hasInk && (
        <button className="ui-press" type="button" onClick={clear}>
          書き直す
        </button>
      )}
      <div className="pk-row pk-face">
        <label className="ui-press pk-picker">
          <Camera size={18} />
          顔写真を撮る
          <input
            type="file"
            accept="image/*"
            capture="user"
            disabled={!name.trim() || hasInk || reading}
            onChange={face}
          />
        </label>
        <label className="ui-press pk-picker" aria-label="顔写真を選ぶ">
          <ImagePlus size={18} />
          選ぶ
          <input
            aria-label="顔写真を選ぶ"
            type="file"
            accept="image/*"
            disabled={!name.trim() || hasInk || reading}
            onChange={face}
          />
        </label>
      </div>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
