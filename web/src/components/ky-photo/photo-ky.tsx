"use client";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Camera,
  Check,
  ChevronRight,
  Files,
  MapPin,
  Pencil,
} from "lucide-react";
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

const headings = ["写真と説明", "3組", "参加者", "記録"];
const descriptionLabel = "状況・作業・防ぎたい危険を、話すか書く";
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
  const [step, setStep] = useState(scope ? 1 : 0),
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
    [askingConsent, setAskingConsent] = useState(false);
  const [hazards, setHazards] = useState<PhotoHazard[]>([]),
    [selected, setSelected] = useState<number[]>([]);
  const [editing, setEditing] = useState<number | null>(null);
  const [participantPending, setParticipantPending] = useState(false);
  const [people, setPeople] = useState<PhotoParticipant[]>([]),
    [record, setRecord] = useState<PhotoRecord | null>(null);
  const [consentedBefore, setConsentedBefore] = useState(false);
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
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
    const first = local[0] ?? "";
    if (scope) setAreaId(first);
    try {
      const saved: unknown = JSON.parse(stored(key + ":labels") ?? "[]");
      if (Array.isArray(saved)) {
        const labels = saved.filter(
          (v) =>
            v &&
            typeof v.label === "string" &&
            typeof v.id === "string" &&
            officialAreaCandidateById(v.id),
        );
        setAddresses(labels);
        if (scope)
          setPlaceLabel(labels.find((v) => v.id === first)?.label ?? "");
      }
    } catch {}
    setPlaces(local);
    setLoadingPlaces(!first && pro && cloud);
    setConsentedBefore(stored(consentKey) === "yes");
    if (pro && cloud)
      fetch(api + "?areas=1", { signal: AbortSignal.timeout(8000) })
        .then(async (r) => {
          if (!r.ok) return;
          const remote = getIds((await r.json()).areas);
          if (live) {
            setPlaces((old) => [...new Set([...old, ...remote])]);
            if (!first && remote.length) setAreaId(remote[0]);
          }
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
  function startSample() {
    setSample(true);
    setHistory(false);
    setRecord(null);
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
    setPlaceLabel("");
    setAreaId(resolveOfficialAreaQuery("横浜市").candidates[0]?.id ?? "");
    go(1);
  }
  const pendingAnalysis = useRef<{ body: string; id: string } | null>(null);
  async function analyze(approved = false) {
    if (lock.current) return;
    if (photo && !sample && !consentedBefore && !approved) {
      setAskingConsent(true);
      return;
    }
    lock.current = true;
    setBusy(true);
    setMessage("");
    try {
      let result: unknown = { work: sampleWork, hazards: sampleHazards };
      if (!sample) {
        if (!photo && !description.trim()) return;
        const body = JSON.stringify({
          ...(photo
            ? { image: photo.slice(23), consent: consentedBefore || approved }
            : {}),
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
        result = data;
        if (photo) setConsentedBefore(remember(consentKey, "yes"));
      }
      const analysis = parsePhotoAnalysis(result);
      if (!analysis) throw new Error("候補がそろいませんでした。");
      setHazards(analysis.hazards);
      setWork(analysis.work);
      setAskingConsent(false);
      setEditing(null);
      setSelected([0, 1, 2]);
      go(2);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "解析できませんでした。");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const draft = useMemo(
    () => ({
      areaId,
      areaLabel: placeLabel || area?.label || "",
      workDate: date,
      weather,
      work,
      photo,
      items: selected.map((i) => hazards[i]),
      participants: people,
    }),
    [
      areaId,
      placeLabel,
      area?.label,
      date,
      weather,
      work,
      photo,
      selected,
      hazards,
      people,
    ],
  );
  const pendingSave = useRef<{
    draft: typeof draft;
    record: PhotoRecord;
  } | null>(null);
  function finish() {
    if (!area || selected.length !== 3 || !people.length || participantPending)
      return;
    void action(async () => {
      // Reuse the record ID if a write succeeded but its response was lost.
      if (pendingSave.current?.draft !== draft) {
        pendingSave.current = {
          draft,
          record: {
            ...draft,
            id: crypto.randomUUID(),
            createdAt: new Date().toISOString(),
          },
        };
      }
      const r = pendingSave.current.record;
      await save(r);
      pendingSave.current = null;
      setRecord(r);
      go(4);
    });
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
    if (pro && !sample) {
      if (!cloud) throw new Error("サーバーに保存できませんでした。");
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
      if (!res.ok) throw new Error("サーバーに保存できませんでした。");
      return;
    }
    await putLocalPhoto(scope ?? "sample", r);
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
        <h1>写真からKY</h1>
        {!history && (step === 0 || step === 1) && (
          <button
            className="ui-press pk-history"
            disabled={busy}
            onClick={() => setHistory(true)}
          >
            <Files size={16} aria-hidden="true" />
            記録
          </button>
        )}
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
                setHistory(false);
                go(4);
              }}
            />
            <button
              className="ui-press"
              onClick={() => {
                setHistory(false);
                setMessage("");
              }}
            >
              戻る
            </button>
          </>
        ) : (
          <>
            {step === 0 ? (
              <>
                <Link
                  className="pk-primary ui-press"
                  href="/auth/signin?callbackUrl=%2Fky%2Fphoto"
                >
                  ログインして始める
                  <ChevronRight size={18} />
                </Link>
                <button className="ui-press" onClick={startSample}>
                  見本で試す
                </button>
                <small>無料は1日1回・ログインが必要</small>
              </>
            ) : (
              <>
                <div className="pk-heading">
                  <small>
                    {sample ? "見本　·　" : ""}
                    {step} / {headings.length}
                  </small>
                  <h2>
                    {step === 1 && !area && !loadingPlaces
                      ? "場所を登録"
                      : headings[step - 1]}
                  </h2>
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
                    {!loadingPlaces && (!area || editingPlace) && (
                      <>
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
                        {askingConsent &&
                        photo &&
                        !sample &&
                        !consentedBefore ? (
                          <>
                            <small>
                              ぼかした現場写真をGoogleのAI（Gemini）に送信
                            </small>
                            {next("同意して送る", () => void analyze(true))}
                          </>
                        ) : (
                          next(
                            busy ? "準備中…" : "危険を探す",
                            () => void analyze(),
                            !photo && !description.trim(),
                          )
                        )}
                      </>
                    )}
                  </div>
                )}
                {step === 2 && (
                  <>
                    <div className="pk-list">
                      {hazards.map((h, i) => {
                        const order = selected.indexOf(i);
                        return (
                          <div className="pk-option" key={i}>
                            <div className="pk-option-row">
                              <button
                                className="ui-press pk-candidate"
                                aria-pressed={order >= 0}
                                onClick={() => {
                                  const next = togglePriority(selected, i);
                                  setSelected(next);
                                  if (
                                    editing !== null &&
                                    !next.includes(editing)
                                  )
                                    setEditing(null);
                                }}
                              >
                                <span className="pk-rank">
                                  {order >= 0 ? (
                                    <>
                                      <span className="sr-only">優先</span>
                                      {order + 1}
                                    </>
                                  ) : (
                                    "＋"
                                  )}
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
                              {order >= 0 && (
                                <button
                                  className="ui-press pk-edit"
                                  aria-label={`優先${order + 1}を直す`}
                                  aria-expanded={editing === i}
                                  onClick={() =>
                                    setEditing(editing === i ? null : i)
                                  }
                                >
                                  <Pencil size={15} aria-hidden="true" />
                                  直す
                                </button>
                              )}
                            </div>
                            {editing === i && order >= 0 && (
                              <HazardFields
                                value={h}
                                index={order}
                                onChange={(edited) =>
                                  setHazards((items) =>
                                    items.map((old, j) =>
                                      i === j ? edited : old,
                                    ),
                                  )
                                }
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                    {next(
                      "この3組で進む",
                      () => go(3),
                      selected.length !== 3 ||
                        !selected.every((i) => parseHazard(hazards[i])),
                    )}
                  </>
                )}
                {step === 3 && (
                  <div className="pk-inputs" inert={busy}>
                    <ParticipantInput
                      scope={scope ?? "sample"}
                      onPending={setParticipantPending}
                      onAdd={(p) => setPeople((current) => [...current, p])}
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
                    {pro && <small>サーバーに保存</small>}
                    {next(
                      busy ? "保存中…" : "記録を作る",
                      finish,
                      !people.length || participantPending,
                    )}
                  </div>
                )}
                {step === 4 && record && (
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
                    <div className="pk-row">
                      {["PDF", "印刷"].map((l, i) => (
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
                  </>
                )}
                {step < 4 && (step > 1 || !scope) && (
                  <button
                    className="ui-press pk-back"
                    disabled={busy}
                    onClick={() => {
                      setParticipantPending(false);
                      go(step - 1);
                    }}
                  >
                    戻る
                  </button>
                )}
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
