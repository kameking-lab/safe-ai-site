"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera, Check, ChevronRight, MapPin } from "lucide-react";
import {
  officialAreaCandidateById,
  resolveOfficialAreaQuery,
} from "@/lib/area/official-area-resolver";
import {
  jstDateTimeParts,
  type KyWeatherSnapshot,
} from "@/lib/ky/zero-friction-types";
import { fetchKyWeatherPrefill } from "@/lib/ky/weather-prefill-v2";
import { createKyHandoffPayload, writeKyHandoff } from "@/lib/ky/handoff";
import {
  parseHazard,
  parsePhotoAnalysis,
  togglePriority,
  type PhotoHazard,
  type PhotoParticipant,
  type PhotoRecord,
} from "@/lib/ky/photo-ky";
import { localPhotos, putLocalPhoto } from "@/lib/ky/photo-local";
import { sampleHazards, sampleWork } from "@/lib/ky/photo-sample";
import { TextareaWithVoice } from "@/components/voice-input-field";
import { PhotoEditor } from "./photo-editor";
import { HazardFields } from "./hazard-fields";
import { ParticipantInput } from "./participant";
import { PhotoHistory } from "./history";
import "./photo.css";

const headings = ["写真と説明", "危険を選ぶ", "3組を見直す", "参加者", "記録"];
const descriptionLabel =
  "現場の状況・作業の説明・特に防ぎたい危険を、話すか書いてください";
const api = "/api/ky/photo-records";
const cloudHeaders = {
  "Content-Type": "application/json",
  "x-cloud-consent": "ky-photo-v1",
};
function stored(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function remember(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}
function getIds(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter(
        (id): id is string =>
          typeof id === "string" && !!officialAreaCandidateById(id),
      )
    : [];
}

export function PhotoKy({
  scope,
  pro,
  cloud,
}: {
  scope: string | null;
  pro: boolean;
  cloud: boolean;
}) {
  const router = useRouter();
  const [step, setStep] = useState(0),
    [sample, setSample] = useState(false),
    [history, setHistory] = useState(false);
  const [query, setQuery] = useState(""),
    [areaId, setAreaId] = useState(""),
    [places, setPlaces] = useState<string[]>([]);
  const [editingPlace, setEditingPlace] = useState(false);
  const [loadingPlaces, setLoadingPlaces] = useState(true);
  const [description, setDescription] = useState("");
  const [addresses, setAddresses] = useState<{ id: string; label: string }[]>(
      [],
    ),
    [placeLabel, setPlaceLabel] = useState("");
  const [date, setDate] = useState(() => jstDateTimeParts().date),
    [weather, setWeather] = useState("未確認"),
    [snapshot, setSnapshot] = useState<KyWeatherSnapshot | null>(null);
  const [photo, setPhoto] = useState(""),
    [work, setWork] = useState(""),
    [consent, setConsent] = useState(false);
  const [hazards, setHazards] = useState<PhotoHazard[]>([]),
    [selected, setSelected] = useState<number[]>([]);
  const [people, setPeople] = useState<PhotoParticipant[]>([]),
    [record, setRecord] = useState<PhotoRecord | null>(null);
  const [consentedBefore, setConsentedBefore] = useState(false);
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [saved, setSaved] = useState(false);
  const lock = useRef(false),
    top = useRef<HTMLDivElement>(null);
  const key = "ky-photo:areas:" + (scope ?? "sample"),
    area = officialAreaCandidateById(areaId);
  const consentKey = "ky-photo:ai-consent:v1:" + (scope ?? "sample");
  useEffect(() => {
    let live = true;
    void localPhotos(scope ?? "sample").catch(() => {});
    let local: string[] = [];
    try {
      local = getIds(JSON.parse(stored(key) ?? "[]"));
    } catch {}
    try {
      const saved: unknown = JSON.parse(stored(key + ":labels") ?? "[]");
      if (Array.isArray(saved))
        setAddresses(
          saved.filter(
            (v) =>
              v &&
              typeof v.label === "string" &&
              typeof v.id === "string" &&
              officialAreaCandidateById(v.id),
          ),
        );
    } catch {}
    setPlaces(local);
    setLoadingPlaces(!local.length && pro && cloud);
    setConsent(stored(consentKey) === "yes");
    setConsentedBefore(stored(consentKey) === "yes");
    if (pro && cloud)
      fetch(api + "?areas=1", { signal: AbortSignal.timeout(8000) })
        .then(async (r) => {
          if (!r.ok) return;
          const remote = getIds((await r.json()).areas);
          if (live) setPlaces((old) => [...new Set([...old, ...remote])]);
        })
        .catch(() => {})
        .finally(() => {
          if (live) setLoadingPlaces(false);
        });
    return () => {
      live = false;
    };
  }, [key, consentKey, pro, cloud, scope]);
  useEffect(() => {
    if (!areaId || !date) return;
    const controller = new AbortController();
    setSnapshot(null);
    setWeather("未確認");
    if (sample) {
      setWeather("晴れ 18℃");
      return;
    }
    fetchKyWeatherPrefill({ areaId, workDate: date, signal: controller.signal })
      .then((r) => {
        if (controller.signal.aborted || !r.ok) return;
        setSnapshot(r.snapshot);
        setWeather(
          [
            r.snapshot.weather,
            r.snapshot.temperatureCelsius !== null
              ? r.snapshot.temperatureCelsius + "℃"
              : null,
          ]
            .filter(Boolean)
            .join(" ") || "未確認",
        );
      })
      .catch(() => {});
    return () => controller.abort();
  }, [areaId, date, sample]);
  function go(n: number) {
    setMessage("");
    setStep(n);
    requestAnimationFrame(() => {
      top.current?.scrollIntoView({ block: "start" });
      top.current?.focus({ preventScroll: true });
    });
  }
  async function saveArea(id: string) {
    const label = query.trim() || officialAreaCandidateById(id)?.label || "";
    setEditingPlace(false);
    if (sample) {
      setAreaId(id);
      setPlaceLabel(label);
      setQuery("");
      return;
    }
    const updated = [
      ...addresses.filter((a) => a.id !== id || a.label !== label),
      { id, label },
    ];
    setAddresses(updated);
    setPlaceLabel(label);
    remember(key + ":labels", JSON.stringify(updated));
    const next = [...new Set([...places, id])];
    setPlaces(next);
    setAreaId(id);
    setQuery("");
    if (!remember(key, JSON.stringify(next)))
      setMessage("この端末に場所を保存できませんでした。");
    if (pro && cloud) {
      try {
        const res = await fetch(api, {
          method: "POST",
          headers: cloudHeaders,
          body: JSON.stringify({ action: "area", areaId: id }),
        });
        if (!res.ok) throw new Error();
      } catch {
        setMessage(
          "場所はこの端末に登録しました。クラウド登録は再度お試しください。",
        );
      }
    }
  }
  function start(demo: boolean) {
    setSample(demo);
    setHistory(false);
    setRecord(null);
    setSaved(false);
    setPhoto("");
    setQuery("");
    setDescription("");
    setEditingPlace(false);
    pendingAnalysis.current = null;
    setWork("");
    setHazards([]);
    setSelected([]);
    setPeople([]);
    setDate(jstDateTimeParts().date);
    setPlaceLabel(
      demo ? "" : (addresses.find((a) => a.id === places[0])?.label ?? ""),
    );
    setAreaId(
      demo
        ? (resolveOfficialAreaQuery("横浜市").candidates[0]?.id ??
            places[0] ??
            "")
        : (places[0] ?? ""),
    );
    go(1);
  }
  const pendingAnalysis = useRef<{ body: string; id: string } | null>(null);
  async function analyze() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setMessage("");
    try {
      if (sample) {
        setHazards(sampleHazards.map((h) => ({ ...h })));
        setWork(sampleWork);
      } else {
        if ((!photo && !description.trim()) || (photo && !consent)) return;
        const body = JSON.stringify({
          ...(photo ? { image: photo.slice(23), consent } : {}),
          work: description.trim(),
          weather,
        });
        if (pendingAnalysis.current?.body !== body)
          pendingAnalysis.current = { body, id: crypto.randomUUID() };
        const res = await fetch("/api/ky/photo-analyze", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-operation-id": pendingAnalysis.current.id,
          },
          body,
        });
        const data = await res.json();
        if (data.error?.code !== "OPERATION_PENDING")
          pendingAnalysis.current = null;
        if (!res.ok)
          throw new Error(data.error?.message || "解析できませんでした。");
        const analysis = parsePhotoAnalysis(data);
        if (!analysis) throw new Error("候補がそろいませんでした。");
        setHazards(analysis.hazards);
        setWork(analysis.work);
        if (photo) setConsentedBefore(remember(consentKey, "yes"));
      }
      setSelected([]);
      go(2);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "解析できませんでした。");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function finish() {
    if (!area || selected.length !== 3 || !people.length) return;
    setRecord({
      id: crypto.randomUUID(),
      areaId,
      areaLabel: placeLabel || area.label,
      workDate: date,
      weather,
      work,
      photo,
      items: selected.map((i) => hazards[i]),
      participants: people,
      createdAt: new Date().toISOString(),
    });
    setSaved(false);
    go(5);
  }
  async function action(fn: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setMessage("");
    try {
      await fn();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "操作できませんでした。");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function save(r: PhotoRecord) {
    if (pro && cloud && !sample) {
      const { photoPdfPages } = await import("@/lib/ky/photo-pdf");
      const pages = await photoPdfPages({
        ...r,
        areaLabel: officialAreaCandidateById(r.areaId)!.label,
      });
      const res = await fetch(api, {
        method: "POST",
        headers: cloudHeaders,
        body: JSON.stringify({ ...r, areaLabel: undefined, pages }),
      });
      if (res.ok) {
        setSaved(true);
        setMessage("クラウドに保存しました。");
        return;
      }
      if ((await res.json()).reason !== "cloud_not_configured")
        throw new Error(
          "クラウドに保存できませんでした。もう一度お試しください。",
        );
    }
    await putLocalPhoto(scope ?? "sample", r);
    setSaved(true);
    setMessage("この端末に保存しました。");
  }
  function handoff(r: PhotoRecord) {
    const id = (i: number) => "photo-hazard-" + (i + 1);
    const ok = writeKyHandoff(
      createKyHandoffPayload({
        source: "photo-ky",
        areaId: r.areaId,
        workDraft: r.work,
        weather: snapshot?.areaId === r.areaId ? snapshot : undefined,
        hazardDrafts: r.items.map((h, i) => ({ id: id(i), title: h.hazard })),
        measureDrafts: r.items.map((h, i) => ({
          id: "photo-measure-" + (i + 1),
          hazardId: id(i),
          text: h.measure,
          level: "administrative",
        })),
      }),
    );
    if (ok) router.push("/ky/paper?source=photo-ky");
    else setMessage("用紙に引き継げませんでした。");
  }
  const next = (label: string, fn: () => void, disabled = false) => (
    <button
      className="ui-press pk-primary"
      disabled={busy || disabled}
      onClick={fn}
    >
      {label}
      <ChevronRight size={18} />
    </button>
  );
  const results = query.trim()
    ? resolveOfficialAreaQuery(query).candidates
    : [];
  return (
    <div className="photo-ky" ref={top} tabIndex={-1}>
      <header>
        <div className="pk-symbol">
          <Camera size={26} />
        </div>
        <div>
          <small>危険予知活動</small>
          <h1>写真からKY</h1>
        </div>
      </header>
      {step > 0 && !history && (
        <div
          className="pk-progress"
          role="progressbar"
          aria-label="KYの進み具合"
          aria-valuemin={1}
          aria-valuemax={headings.length}
          aria-valuenow={step}
          aria-valuetext={headings[step - 1]}
        >
          {headings.map((h, i) => (
            <i key={h} data-active={i < step} />
          ))}
        </div>
      )}
      <div className="pk-content">
        {history ? (
          <>
            <PhotoHistory
              scope={scope}
              cloud={cloud}
              onOpen={(r) => {
                setRecord(r);
                setSnapshot(null);
                setSaved(true);
                setHistory(false);
                go(5);
              }}
            />
            <button
              className="ui-press"
              onClick={() => {
                setHistory(false);
                go(0);
              }}
            >
              最初に戻る
            </button>
          </>
        ) : (
          <>
            {step === 0 ? (
              <>
                <div className="pk-cover">
                  <Image
                    unoptimized
                    width={320}
                    height={180}
                    src="/ky-photo/sample.webp"
                    alt="荷物を運ぶ倉庫の作業風景"
                  />
                </div>
                <h2>写真から危険予知を作る</h2>
                <p>
                  写真だけ、文章だけ、または両方から危険と対策を3組選び、参加者と一緒に記録します。
                </p>
                {scope ? (
                  next("写真・文章で始める", () => start(false), loadingPlaces)
                ) : (
                  <Link
                    className="pk-primary ui-press"
                    href="/auth/signin?callbackUrl=%2Fky%2Fphoto"
                  >
                    ログインして始める
                    <ChevronRight size={18} />
                  </Link>
                )}
                <button className="ui-press" onClick={() => start(true)}>
                  見本の写真で試す
                </button>
                <small>無料は1日1回・ログインが必要</small>
                <button className="ui-press" onClick={() => setHistory(true)}>
                  保存した記録
                </button>
              </>
            ) : (
              <>
                <div className="pk-heading">
                  <small>
                    {sample ? "見本　·　" : ""}
                    {step} / 5
                  </small>
                  <h2>{headings[step - 1]}</h2>
                </div>
                {step === 1 && (
                  <div className="pk-inputs" inert={busy} aria-busy={busy}>
                    {area && (
                      <button
                        className="ui-press pk-context"
                        aria-expanded={editingPlace}
                        disabled={busy}
                        onClick={() => setEditingPlace(!editingPlace)}
                      >
                        <span>
                          {date}・{placeLabel || area.label}・
                          {weather === "未確認" ? "天気 未確認" : weather}
                        </span>
                        <ChevronRight size={16} aria-hidden="true" />
                      </button>
                    )}
                    {(!area || editingPlace) && (
                      <>
                        {!area && <h3>場所を登録</h3>}
                        <label>
                          住所から登録
                          <input
                            maxLength={160}
                            placeholder="例　横浜市中区"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                          />
                        </label>
                        {results.map((a) => (
                          <button
                            className="ui-press"
                            key={a.id}
                            onClick={() => void saveArea(a.id)}
                          >
                            <MapPin size={17} /> {a.label}を登録
                          </button>
                        ))}
                        {query && !results.length && (
                          <small>市区町村名で探してください。</small>
                        )}
                        <div className="pk-list">
                          {[
                            ...addresses,
                            ...[
                              ...new Set([
                                ...places,
                                ...(areaId ? [areaId] : []),
                              ]),
                            ]
                              .filter(
                                (id) => !addresses.some((a) => a.id === id),
                              )
                              .map((id) => ({
                                id,
                                label:
                                  officialAreaCandidateById(id)?.label ?? id,
                              })),
                          ].map((a) => {
                            const checked =
                              a.id === areaId &&
                              a.label === (placeLabel || area?.label);
                            return (
                              <button
                                className="ui-press"
                                aria-pressed={checked}
                                key={JSON.stringify(a)}
                                onClick={() => {
                                  setAreaId(a.id);
                                  setPlaceLabel(a.label);
                                }}
                              >
                                <MapPin size={18} />
                                {a.label}
                                {checked && <Check size={18} />}
                              </button>
                            );
                          })}
                        </div>
                        {area && (
                          <label>
                            作業日
                            <input
                              type="date"
                              value={date}
                              onChange={(e) => {
                                if (e.target.value) setDate(e.target.value);
                              }}
                            />
                          </label>
                        )}
                      </>
                    )}
                    {area && (
                      <>
                        <PhotoEditor
                          sample={sample}
                          initial={photo}
                          onReady={setPhoto}
                          onBusy={setBusy}
                        />
                        <div className="pk-description">
                          <label htmlFor="ky-photo-description">
                            {descriptionLabel}
                          </label>
                          <TextareaWithVoice
                            id="ky-photo-description"
                            voiceLabel="現場の説明"
                            value={description}
                            maxLength={500}
                            rows={4}
                            placeholder="例：2階の外壁を足場の上で塗装します。上で材料を運ぶ人と、下で塗料を混ぜる人がいます。特に墜落と、シンナーを吸い込むことを防ぎたいです。"
                            onChange={(e) =>
                              setDescription(
                                Array.from(e.target.value)
                                  .slice(0, 500)
                                  .join(""),
                              )
                            }
                          />
                        </div>
                        {photo && !sample && !consentedBefore && (
                          <label className="pk-check">
                            <input
                              type="checkbox"
                              checked={consent}
                              onChange={(e) => {
                                setConsent(e.target.checked);
                                if (!e.target.checked) remember(consentKey, "");
                              }}
                            />
                            現場写真は、顔をぼかしたうえでGoogleのAI（Gemini）に送って危険を探します。
                          </label>
                        )}
                        {next(
                          busy ? "準備中…" : "危険を探す",
                          () => void analyze(),
                          (!photo && !description.trim()) ||
                            (!!photo && !sample && !consent),
                        )}
                      </>
                    )}
                  </div>
                )}
                {step === 2 && (
                  <>
                    <p>優先したい順に3組選んでください。</p>
                    <div className="pk-list">
                      {hazards.map((h, i) => {
                        const order = selected.indexOf(i);
                        return (
                          <button
                            className="ui-press pk-candidate"
                            key={i}
                            aria-pressed={order >= 0}
                            disabled={order < 0 && selected.length === 3}
                            onClick={() =>
                              setSelected(togglePriority(selected, i))
                            }
                          >
                            <span className="pk-rank">
                              {order >= 0 ? order + 1 : "＋"}
                            </span>
                            <span>
                              <strong>{h.hazard}</strong>
                              <small>{h.measure}</small>
                            </span>
                            <b
                              aria-label={`リスク点 ${h.likelihood * h.severity}から${h.residualLikelihood * h.residualSeverity}`}
                            >
                              {h.likelihood * h.severity}→
                              {h.residualLikelihood * h.residualSeverity}点
                            </b>
                          </button>
                        );
                      })}
                    </div>
                    {next(
                      "選んだ3組を確認",
                      () => go(3),
                      selected.length !== 3,
                    )}
                  </>
                )}
                {step === 3 && (
                  <>
                    {selected.map((i, n) => (
                      <HazardFields
                        key={i}
                        value={hazards[i]}
                        index={n}
                        onChange={(h) =>
                          setHazards((items) =>
                            items.map((old, j) => (i === j ? h : old)),
                          )
                        }
                      />
                    ))}
                    {next(
                      "参加者へ",
                      () => go(4),
                      !selected.every((i) => parseHazard(hazards[i])),
                    )}
                  </>
                )}
                {step === 4 && (
                  <>
                    <ParticipantInput
                      onAdd={(p) => setPeople([...people, p])}
                    />
                    {people.map((p, i) => (
                      <div className="pk-row" key={i}>
                        <Image
                          unoptimized
                          width={320}
                          height={180}
                          className="pk-avatar"
                          alt={p.kind === "sign" ? "サイン" : "顔写真"}
                          src={p.image}
                        />
                        <strong>{p.name}</strong>
                        <button
                          className="ui-press"
                          onClick={() =>
                            setPeople(people.filter((_, j) => j !== i))
                          }
                        >
                          外す
                        </button>
                      </div>
                    ))}
                    {next("まとめを見る", finish, !people.length)}
                  </>
                )}
                {step === 5 && record && (
                  <>
                    <div className="pk-summary">
                      <small>
                        {record.workDate}　{record.areaLabel}
                      </small>
                      <h3>{record.work}</h3>
                      <p>
                        {record.weather === "未確認"
                          ? "天気 未確認"
                          : record.weather}
                      </p>
                      {record.photo && (
                        <Image
                          unoptimized
                          width={320}
                          height={180}
                          className="pk-site"
                          src={record.photo}
                          alt="KYの現場写真"
                        />
                      )}
                      {record.items.map((h, i) => (
                        <div className="pk-result" key={i}>
                          <b>{i + 1}</b>
                          <div>
                            <strong>{h.hazard}</strong>
                            <p>{h.measure}</p>
                            <small>
                              対策前 {h.likelihood}×{h.severity} → 対策後{" "}
                              {h.residualLikelihood}×{h.residualSeverity}
                            </small>
                          </div>
                        </div>
                      ))}
                      <h3>参加確認</h3>
                      <div className="pk-people">
                        {record.participants.map((p, i) => (
                          <figure key={i}>
                            <Image
                              unoptimized
                              width={320}
                              height={180}
                              className="pk-avatar"
                              src={p.image}
                              alt={
                                p.kind === "sign" ? "手書きサイン" : "顔写真"
                              }
                            />
                            <figcaption>{p.name}</figcaption>
                          </figure>
                        ))}
                      </div>
                      <small>
                        作成　
                        {new Date(record.createdAt).toLocaleString("ja-JP", {
                          timeZone: "Asia/Tokyo",
                        })}{" "}
                        JST
                      </small>
                    </div>
                    {next(
                      saved
                        ? "保存済み"
                        : pro && cloud && !sample
                          ? "クラウドに保存"
                          : "端末に保存",
                      () => void action(() => save(record)),
                      saved,
                    )}
                    <div className="pk-row">
                      {["PDFで保存", "印刷"].map((l, i) => (
                        <button
                          className="ui-press"
                          key={l}
                          disabled={busy}
                          onClick={() =>
                            void action(async () => {
                              const { exportPhoto } =
                                await import("@/lib/ky/photo-pdf");
                              let printable = record;
                              if (
                                record.participants.some(
                                  (p) => !p.image.startsWith("data:"),
                                )
                              ) {
                                const response = await fetch(
                                  api + "?id=" + record.id,
                                  { cache: "no-store" },
                                );
                                if (
                                  !response.ok ||
                                  !response.headers
                                    .get("content-type")
                                    ?.includes("application/json")
                                )
                                  throw new Error(
                                    "保存した記録から開き直してください。",
                                  );
                                printable = (await response.json()).record;
                              }
                              await exportPhoto(printable, !!i);
                            })
                          }
                        >
                          {l}
                        </button>
                      ))}
                    </div>
                    <button
                      className="ui-press"
                      onClick={() => handoff(record)}
                    >
                      KY用紙へ
                    </button>
                    <button
                      className="ui-press"
                      onClick={() => setHistory(true)}
                    >
                      保存した記録
                    </button>
                  </>
                )}
                <button
                  className="ui-press pk-back"
                  disabled={busy}
                  onClick={() => go(step === 5 && saved ? 0 : step - 1)}
                >
                  戻る
                </button>
              </>
            )}
          </>
        )}
        {message && (
          <p role="status" className="pk-message">
            {message}
          </p>
        )}
      </div>
    </div>
  );
}
