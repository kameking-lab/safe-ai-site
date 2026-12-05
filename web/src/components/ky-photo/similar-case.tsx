"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { accidentType, ownAccidentType, workWords } from "@/lib/ky/photo-ky";

type Found = { id: string; title: string };

/**
 * 選んだ危険と同じ型の、公開済みの死亡例を1行だけ。見つからなければ何も出さない。
 * 職長が書いた危険（own）は言葉の照合が1つの型に決まるときだけ付け、決まらなければそう出す。
 */
export function SimilarCase({
  hazard,
  work,
  own = false,
}: {
  hazard: string;
  work: string;
  own?: boolean;
}) {
  const type = own ? ownAccidentType(hazard) : accidentType(hazard);
  const [found, setFound] = useState<Found | null>(null);
  useEffect(() => {
    if (!type) return;
    let live = true;
    const params = new URLSearchParams({ type });
    const words = workWords(`${work} ${hazard}`);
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
  }, [type, work, hazard]);
  if (own && !type)
    return <small className="pk-similar-none">合う型が見つかりません</small>;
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
