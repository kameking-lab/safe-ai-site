"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { accidentType, workWords } from "@/lib/ky/photo-ky";

type Found = { id: string; title: string };

/** 選んだ危険と同じ型の、公開済みの死亡例を1行だけ。見つからなければ何も出さない。 */
export function SimilarCase({
  hazard,
  work,
}: {
  hazard: string;
  work: string;
}) {
  const type = accidentType(hazard);
  const [found, setFound] = useState<Found | null>(null);
  useEffect(() => {
    if (!type) return;
    let live = true;
    const params = new URLSearchParams({ type });
    const words = workWords(work);
    if (words.length) params.set("kw", words.join(","));
    fetch("/api/ky/similar-case?" + params.toString(), {
      signal: AbortSignal.timeout(8000),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { case?: Partial<Found> | null } | null) => {
        const c = d?.case;
        if (
          live &&
          c &&
          typeof c.id === "string" &&
          typeof c.title === "string"
        )
          setFound({ id: c.id, title: c.title });
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [type, work]);
  if (!found) return null;
  return (
    <Link
      className="pk-similar"
      href={"/fatal-accidents/" + encodeURIComponent(found.id)}
    >
      <span>同じ型の死亡例</span>
      {found.title}
    </Link>
  );
}
