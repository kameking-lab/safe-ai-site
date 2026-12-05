"use client";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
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
  type KyControlLevel,
  type KyWeatherSnapshot,
} from "@/lib/ky/zero-friction-types";
import { fetchKyWeatherPrefill } from "@/lib/ky/weather-prefill-v2";
import { createKyHandoffPayload, writeKyHandoff } from "@/lib/ky/handoff";
import {
  actionGoal,
  addedHazard,
  blank,
  decisionLine,
  editHazard,
  finalHazard,
  markOf,
  parseHazard,
  parsePhotoAnalysis,
  points,
  scoreLine,
  shortText,
  skippedSerious,
  togglePriority,
  type EditingHazard,
  type PhotoHazard,
  type PhotoParticipant,
  type PhotoRecord,
} from "@/lib/ky/photo-ky";
import {
  clearPhotoDraft,
  deleteLocalPhoto,
  getPhotoDraft,
  localPhotos,
  putLocalPhoto,
  putPhotoDraft,
} from "@/lib/ky/photo-local";
import { placeText } from "@/lib/ky/photo-image";
import { sampleChecks, sampleHazards, sampleWork } from "@/lib/ky/photo-sample";
import {
  InputWithVoice,
  TextareaWithVoice,
} from "@/components/voice-input-field";
import { PhotoEditor } from "./photo-editor";
import { HazardFields } from "./hazard-fields";
import { ParticipantInput, type SignatureCommit } from "./participant";
import { PhotoHistory } from "./history";
import { SimilarCase } from "./similar-case";
import { SkippedSerious } from "./skipped";
import "./photo.css";

const headings = ["写真と説明", "3組", "参加者", "記録"];
const descriptionLabel = "状況・作業・防ぎたい危険を、話すか書く";
const api = "/api/ky/photo-records";
const cloudConsentVersion = "ky-photo-v1";
const cloudHeaders = {
  "Content-Type": "application/json",
  "x-cloud-consent": cloudConsentVersion,
};
export const offlineMessage = "通信できませんでした。電波の良い所でもう一度";
const localFailMessage = "この端末に保存できませんでした。PDFで残してください";
const cloudFailMessage = "サーバーに保存できませんでした。この端末に残しました";
const faceFailMessage = "顔を自動でぼかせませんでした。指でなぞってください";
const japanese = /[぀-ヿ一-鿿]/u;
const clip = (v: string, n: number) => Array.from(v).slice(0, n).join("");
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
function hasCloudConsent(raw: string | null) {
  try {
    return JSON.parse(raw ?? "null")?.version === cloudConsentVersion;
  } catch {
    return false;
  }
}
type Reply = { error?: { code?: string; message?: string } } | null;
/** POST with a timeout; network failures and non-JSON replies never leak raw errors. */
async function send(url: string, init: RequestInit) {
  let res: Response;
  try {
    res = await fetch(url, { ...init, signal: AbortSignal.timeout(70000) });
  } catch {
    throw new Error(offlineMessage);
  }
  let data: Reply = null;
  try {
    data = (await res.json()) as Reply;
  } catch {}
  return { res, data };
}
/** Map a free-text measure to the paper form's control level. */
export function measureLevel(text: string): KyControlLevel {
  if (
    /保護具|ヘルメット|保護帽|安全帯|墜落制止|ハーネス|手袋|保護メガネ|ゴーグル|マスク|耳栓|安全靴|着用/u.test(
      text,
    )
  )
    return "ppe";
  if (/撤去|なくす|無くす|やめる|使わない|廃止/u.test(text))
    return "elimination";
  if (
    /手すり|手摺|柵|囲い|カバー|ガード|固定|設置|養生|ネット|換気|排気|ストッパー|分ける|区画|仕切/u.test(
      text,
    )
  )
    return "engineering";
  return "administrative";
}
/** 行動目標の既定：優先1の対策から。対策が未記入なら危険の文から。 */
function goalOf(h: PhotoHazard) {
  if (h.measure.trim()) return actionGoal(h.measure);
  return h.hazard.trim() ? "「" + h.hazard.trim() + "」を防ごう ヨシ！" : "";
}
type Nav = "push" | "none";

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
    [snapshot, setSnapshot] = useState<{
      date: string;
      value: KyWeatherSnapshot;
    } | null>(null);
  const [photo, setPhoto] = useState(""),
    [faces, setFaces] = useState<number | null | undefined>(undefined),
    [work, setWork] = useState("");
  const [hazards, setHazards] = useState<EditingHazard[]>([]),
    [checks, setChecks] = useState<string[]>([]),
    [selected, setSelected] = useState<number[]>([]),
    [lastKey, setLastKey] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const [adding, setAdding] = useState(false),
    [addText, setAddText] = useState({ hazard: "", measure: "" });
  const [leader, setLeader] = useState(""),
    [goal, setGoal] = useState<string | null>(null),
    [checked, setChecked] = useState(false),
    [analysisFailed, setAnalysisFailed] = useState(false);
  const [participantPending, setParticipantPending] = useState(false),
    [inkPending, setInkPending] = useState(false);
  const [people, setPeople] = useState<PhotoParticipant[]>([]),
    [record, setRecord] = useState<PhotoRecord | null>(null),
    [cloudRetry, setCloudRetry] = useState(false);
  const [cloudConsent, setCloudConsent] = useState(false);
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [failed, setFailed] = useState(0);
  const lock = useRef(false),
    top = useRef<HTMLDivElement>(null),
    heading = useRef<HTMLHeadingElement>(null),
    actionButton = useRef<HTMLButtonElement>(null),
    signature = useRef<SignatureCommit>(null),
    moved = useRef(false);
  const pendingAnalysis = useRef<{
    key: string;
    body: string;
    id: string;
  } | null>(null);
  const key = "ky-photo:areas:" + (scope ?? "sample"),
    area = officialAreaCandidateById(areaId);
  const cloudConsentKey = "ky-photo:cloud-consent:" + (scope ?? "sample");
  const leaderKey = "ky-photo:leader:" + (scope ?? "sample");
  const persist = !!scope && !sample;
  const analysisKey = photo + "\n" + description.trim();
  const reuse = hazards.length > 0 && analysisKey === lastKey;
  useEffect(() => {
    let live = true;
    if (scope) void localPhotos(scope).catch(() => {});
    else {
      // Older releases kept sample records; the sample now stores nothing.
      try {
        if (typeof indexedDB !== "undefined")
          indexedDB.deleteDatabase("ky-photo:sample");
      } catch {}
    }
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
    if (scope) setLeader(stored(leaderKey) ?? "");
    setCloudConsent(hasCloudConsent(stored(cloudConsentKey)));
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
  }, [key, cloudConsentKey, leaderKey, pro, cloud, scope]);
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
        setSnapshot({ date, value: r.snapshot });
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
  function pushStep(n: number) {
    try {
      window.history.pushState({ ...window.history.state, pkStep: n }, "");
    } catch {}
  }
  function go(n: number, nav: Nav = "push") {
    setMessage("");
    // The tick is for this record only; leaving the step asks again.
    setChecked(false);
    setStep(n);
    moved.current = true;
    if (nav === "push") pushStep(n);
  }
  // Move focus to the new step's heading so screen readers follow along.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    top.current?.scrollIntoView?.({ block: "start" });
    heading.current?.focus({ preventScroll: true });
  }, [step, history]);
  // After a failure, put focus back on the button that failed.
  useEffect(() => {
    if (failed) actionButton.current?.focus();
  }, [failed]);
  function fail(text: string) {
    setMessage(text);
    setFailed((n) => n + 1);
  }
  function nextKy(nav: Nav = "push") {
    setRecord(null);
    setCloudRetry(false);
    setPhoto("");
    setFaces(undefined);
    setDescription("");
    setWork("");
    setHazards([]);
    setChecks([]);
    setSelected([]);
    setLastKey("");
    setEditing(null);
    setAdding(false);
    setAddText({ hazard: "", measure: "" });
    setGoal(null);
    setAnalysisFailed(false);
    setPeople([]);
    setParticipantPending(false);
    setInkPending(false);
    pendingAnalysis.current = null;
    if (persist) void clearPhotoDraft(scope!).catch(() => {});
    go(1, nav);
  }
  // Browser Back walks back through the steps instead of leaving the page.
  const view = useRef({
    step,
    hazards: 0,
    selected: 0,
    record: false,
    go,
    nextKy,
  });
  useEffect(() => {
    view.current = {
      step,
      hazards: hazards.length,
      selected: selected.length,
      record: !!record,
      go,
      nextKy,
    };
  });
  useEffect(() => {
    const first = scope ? 1 : 0;
    try {
      window.history.replaceState(
        { ...window.history.state, pkStep: first },
        "",
      );
    } catch {}
    const onPop = (e: PopStateEvent) => {
      const n: unknown = (e.state as { pkStep?: unknown } | null)?.pkStep;
      const v = view.current;
      if (typeof n !== "number" || n === v.step) return;
      setHistory(false);
      const ok =
        v.step !== 4 &&
        (n <= 1 ||
          (n === 2 && v.hazards > 0) ||
          (n === 3 && v.selected > 0) ||
          (n === 4 && v.record));
      const target = ok ? Math.max(n, first) : first;
      // Keep this entry in line with the step actually shown.
      if (target !== n)
        try {
          window.history.replaceState(
            { ...window.history.state, pkStep: target },
            "",
          );
        } catch {}
      // Back from a finished record starts the next KY rather than re-saving.
      if (v.step === 4) v.nextKy("none");
      else v.go(target, "none");
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [scope]);
  // Restore an unfinished KY after a reload.
  useEffect(() => {
    if (!scope) return;
    let live = true;
    getPhotoDraft(scope)
      .then((d) => {
        const v = view.current;
        if (!live || !d || v.step > 1 || v.hazards) return;
        if (!officialAreaCandidateById(d.areaId)) return;
        setAreaId(d.areaId);
        setPlaceLabel(d.placeLabel);
        setDate(d.date);
        setDescription(d.description);
        setPhoto(d.photo);
        setFaces(d.faces);
        setWork(d.work);
        setHazards(d.hazards);
        setChecks(d.checks ?? []);
        setSelected(d.selected);
        setPeople(d.participants);
        setLastKey(d.analysisKey);
        if (d.leader !== undefined) setLeader(d.leader);
        if (d.goal !== undefined) setGoal(d.goal);
        for (let s = 2; s <= d.step; s++) pushStep(s);
        go(d.step, "none");
      })
      .catch(() => {});
    return () => {
      live = false;
    };
    // Runs once per signed-in scope; later edits are saved, not restored.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope]);
  useEffect(() => {
    if (!persist || step < 2 || step > 3) return;
    const timer = setTimeout(() => {
      void putPhotoDraft(scope!, {
        savedAt: new Date().toISOString(),
        step,
        areaId,
        placeLabel,
        date,
        weather,
        description,
        photo,
        faces,
        work,
        hazards: hazards.map(finalHazard),
        checks,
        selected,
        participants: people,
        analysisKey: lastKey,
        leader,
        goal,
      }).catch(() => {});
    }, 400);
    return () => clearTimeout(timer);
  }, [
    persist,
    scope,
    step,
    areaId,
    placeLabel,
    date,
    weather,
    description,
    photo,
    faces,
    work,
    hazards,
    checks,
    selected,
    people,
    lastKey,
    leader,
    goal,
  ]);
  const onPhoto = useCallback((url: string, n?: number | null) => {
    setPhoto(url);
    if (n !== undefined) setFaces(n);
  }, []);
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
    // Cloud writes wait for the cloud-saving consent.
    if (pro && cloud && cloudConsent) {
      try {
        const res = await fetch(api, {
          method: "POST",
          headers: cloudHeaders,
          body: JSON.stringify({ action: "area", areaId: id }),
          signal: AbortSignal.timeout(20000),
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
    setQuery("");
    setEditingPlace(false);
    setDate(jstDateTimeParts().date);
    setPlaceLabel("");
    setAreaId(resolveOfficialAreaQuery("横浜市").candidates[0]?.id ?? "");
    nextKy();
  }
  async function analyze() {
    if (lock.current) return;
    // Unchanged photo and text: reuse the candidates instead of paying again.
    if (reuse) {
      go(2);
      return;
    }
    lock.current = true;
    setBusy(true);
    setMessage("");
    try {
      let result: unknown = {
        work: sampleWork,
        hazards: sampleHazards,
        checks: sampleChecks,
      };
      if (!sample) {
        if (!photo && !description.trim()) return;
        // A retry of the same photo and text keeps its request id and weather,
        // so a reply lost on the way back is not charged twice.
        if (pendingAnalysis.current?.key !== analysisKey)
          pendingAnalysis.current = {
            key: analysisKey,
            id: crypto.randomUUID(),
            body: JSON.stringify({
              ...(photo
                ? {
                    image: photo.slice(23),
                    consent: true,
                  }
                : {}),
              work: description.trim(),
              weather,
            }),
          };
        const pending = pendingAnalysis.current;
        const { res, data } = await send("/api/ky/photo-analyze", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-operation-id": pending.id,
          },
          body: pending.body,
        });
        if (!data) throw new Error(offlineMessage);
        if (data.error?.code !== "OPERATION_PENDING")
          pendingAnalysis.current = null;
        if (!res.ok) {
          const text = data.error?.message ?? "";
          throw new Error(
            japanese.test(text) ? text : "解析できませんでした。",
          );
        }
        result = data;
      }
      const analysis = parsePhotoAnalysis(result);
      if (!analysis) throw new Error("候補がそろいませんでした。");
      setHazards(
        analysis.hazards.map((h): PhotoHazard => ({ ...h, origin: "ai" })),
      );
      setWork(analysis.work);
      setChecks(analysis.checks);
      setAnalysisFailed(false);
      setEditing(null);
      setAdding(false);
      setGoal(null);
      setSelected([0, 1, 2]);
      setLastKey(analysisKey);
      go(2);
    } catch (e) {
      if (!sample) setAnalysisFailed(true);
      fail(e instanceof Error ? e.message : "解析できませんでした。");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function action(fn: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setMessage("");
    try {
      await fn();
    } catch (e) {
      fail(e instanceof Error ? e.message : "操作できませんでした。");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function saveCloud(r: PhotoRecord) {
    const { photoPdfPages } = await import("@/lib/ky/photo-pdf");
    // The server copy carries only the official area name, not the typed address.
    const pages = await photoPdfPages({
      ...r,
      areaLabel: officialAreaCandidateById(r.areaId)!.label,
    });
    const { res } = await send(api, {
      method: "POST",
      headers: cloudHeaders,
      body: JSON.stringify({ ...r, areaLabel: undefined, pages }),
    });
    if (!res.ok) throw new Error();
  }
  async function saveLocal(r: PhotoRecord) {
    try {
      await putLocalPhoto(scope!, r);
      return true;
    } catch {
      return false;
    }
  }
  function finish(useCloud: boolean) {
    if (
      lock.current ||
      !area ||
      !selected.length ||
      selected.length > 3 ||
      participantPending ||
      !checked
    )
      return;
    // A signature still waiting for its next stroke is taken as it is.
    const committed = inkPending ? (signature.current?.() ?? null) : null;
    const participants = committed ? [...people, committed] : people;
    if (!participants.length) return;
    if (committed) setPeople(participants);
    const items = selected.map((i) => finalHazard(hazards[i]));
    const skipped = skippedSerious(hazards, selected);
    const decidedBy = leader.trim() || participants[0].name;
    const goalText = (goal ?? goalOf(items[0])).trim();
    if (!sample && leader.trim()) remember(leaderKey, decidedBy);
    const r: PhotoRecord = {
      id: crypto.randomUUID(),
      areaId,
      areaLabel: placeLabel || area.label,
      workDate: date,
      weather,
      work,
      photo,
      items,
      participants,
      createdAt: new Date().toISOString(),
      leader: decidedBy,
      ...(goalText ? { goal: goalText } : {}),
      ...(sample ? { sample: true } : {}),
      ...(skipped.length ? { skipped } : {}),
    };
    void action(async () => {
      let note = "",
        retry = false;
      // The sample keeps nothing: no names, faces or signatures are stored.
      if (sample) note = "";
      else if (pro && cloud && useCloud) {
        try {
          await saveCloud(r);
        } catch {
          retry = true;
          note = (await saveLocal(r)) ? cloudFailMessage : localFailMessage;
        }
      } else if (!(await saveLocal(r))) note = localFailMessage;
      if (persist) void clearPhotoDraft(scope!).catch(() => {});
      setRecord(r);
      setCloudRetry(retry);
      go(4);
      setMessage(note);
    });
  }
  function retryCloud() {
    if (!record) return;
    void action(async () => {
      try {
        await saveCloud(record);
      } catch {
        throw new Error("サーバーに保存できませんでした。");
      }
      setCloudRetry(false);
      void deleteLocalPhoto(scope!, record.id).catch(() => {});
    });
  }
  function handoff(r: PhotoRecord) {
    const id = (i: number) => "photo-hazard-" + (i + 1);
    const weatherFits =
      snapshot?.value.areaId === r.areaId &&
      snapshot.date === r.workDate &&
      r.workDate === jstDateTimeParts().date;
    const ok = writeKyHandoff(
      createKyHandoffPayload({
        source: "photo-ky",
        areaId: r.areaId,
        workDraft: r.work,
        workDate: r.workDate,
        participantNames: r.participants.map((participant) => participant.name),
        weather: weatherFits && snapshot ? snapshot.value : null,
        hazardDrafts: r.items.map((h, i) => ({ id: id(i), title: h.hazard })),
        measureDrafts: r.items.flatMap((h, i) =>
          h.measure
            ? [
                {
                  id: "photo-measure-" + (i + 1),
                  hazardId: id(i),
                  text: h.measure,
                  level: measureLevel(h.measure),
                },
              ]
            : [],
        ),
      }),
    );
    if (ok) router.push("/ky/paper?source=photo-ky");
    else setMessage("用紙に引き継げませんでした。");
  }
  /** AIが使えない朝も、書いた説明を持ってKY用紙で続ける。 */
  function continueOnPaper() {
    const fits =
      snapshot?.value.areaId === areaId &&
      snapshot.date === date &&
      date === jstDateTimeParts().date;
    const ok = writeKyHandoff(
      createKyHandoffPayload({
        source: "photo-ky",
        ...(area ? { areaId } : {}),
        weather: fits && snapshot ? snapshot.value : undefined,
        ...(description.trim() ? { workDraft: description.trim() } : {}),
      }),
    );
    if (ok) router.push("/ky/paper?source=photo-ky");
    else setMessage("用紙に引き継げませんでした。");
  }
  function addOwn() {
    if (!shortText(addText.hazard) || !shortText(addText.measure)) return;
    const index = hazards.length;
    setHazards([...hazards, addedHazard(addText.hazard, addText.measure)]);
    setSelected(togglePriority(selected, index));
    setAddText({ hazard: "", measure: "" });
    setAdding(false);
  }
  const next = (label: string, fn: () => void, disabled = false) => (
    <button
      ref={actionButton}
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
  const askCloud = pro && cloud && !sample && !cloudConsent;
  const cannotFinish =
    participantPending || (!people.length && !inkPending) || !checked;
  const autoGoal = hazards[selected[0]] ? goalOf(hazards[selected[0]]) : "";
  const skipped = skippedSerious(hazards, selected);
  const signedNames = people.map((p) => p.name);
  return (
    <div className="photo-ky" ref={top} tabIndex={-1}>
      <header>
        <div className="pk-symbol">
          <Camera size={26} />
        </div>
        <h1>写真からKY</h1>
        {scope && !history && step === 1 && (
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
              pro={pro}
              onOpen={(r) => {
                setRecord(r);
                setCloudRetry(false);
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
                <Link className="pk-textlink" href="/ky/paper">
                  AIを使わずKY用紙で書く
                </Link>
              </>
            ) : (
              <>
                <div className="pk-heading">
                  <small>
                    {sample ? "見本　·　" : ""}
                    {step} / {headings.length}
                  </small>
                  <h2 ref={heading} tabIndex={-1}>
                    {step === 1 && !area && !loadingPlaces
                      ? "場所を登録"
                      : headings[step - 1]}
                  </h2>
                </div>
                {step === 1 && (
                  <div className="pk-inputs" inert={busy} aria-busy={busy}>
                    {loadingPlaces && !area && (
                      <small role="status">場所を読み込み中…</small>
                    )}
                    {area && (
                      <button
                        className="ui-press pk-context"
                        aria-expanded={editingPlace}
                        disabled={busy}
                        onClick={() => setEditingPlace(!editingPlace)}
                      >
                        <span>
                          {date}・{placeText(placeLabel || area.label)}・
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
                                  setEditingPlace(false);
                                }}
                              >
                                <MapPin size={18} />
                                {placeText(a.label)}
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
                          onReady={onPhoto}
                          onBusy={setBusy}
                        />
                        {!sample && (
                          <small className="pk-note">
                            顔が残ることがあります。氏名・車番はぼかしません。写る場合は説明だけで進められます
                          </small>
                        )}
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
                        {photo && !sample && !reuse && faces !== undefined && (
                          <small role="status" className="pk-faces">
                            {faces === null
                              ? faceFailMessage
                              : faces
                                ? `顔 ${faces}つをぼかしました`
                                : "顔は見つかりませんでした"}
                          </small>
                        )}
                        {!sample && !reuse && (
                          <small>
                            Google Geminiで処理します。{" "}
                            <Link href="/privacy" className="underline">プライバシーポリシー</Link>
                          </small>
                        )}
                        {next(
                            busy
                              ? "準備中…"
                              : reuse
                                ? "候補へ進む"
                                : photo && !sample
                                  ? "ぼかしを確認して送る"
                                  : "危険を探す",
                            () => void analyze(),
                            !photo && !description.trim(),
                        )}
                        {analysisFailed && !busy && (
                          <button
                            className="ui-press pk-fallback"
                            onClick={continueOnPaper}
                          >
                            KY用紙で続ける
                          </button>
                        )}
                        {!analysisFailed && (
                          <button
                            className="pk-textlink"
                            disabled={busy}
                            onClick={continueOnPaper}
                          >
                            AIを使わずKY用紙で書く
                          </button>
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
                                  <strong>
                                    {h.hazard}
                                    {h.severity === 3 && (
                                      <i
                                        className="pk-mark"
                                        data-origin="serious"
                                      >
                                        重大
                                      </i>
                                    )}
                                    {h.origin === "added" && (
                                      <i className="pk-mark">追加</i>
                                    )}
                                  </strong>
                                  <small>{h.measure || blank}</small>
                                </span>
                                <b
                                  aria-label={`リスク点 ${points(h.likelihood, h.severity) ?? blank}から${points(h.residualLikelihood, h.residualSeverity) ?? blank}`}
                                >
                                  {points(h.likelihood, h.severity) ?? "－"}→
                                  {points(
                                    h.residualLikelihood,
                                    h.residualSeverity,
                                  ) ?? "－"}
                                  点
                                </b>
                              </button>
                              {order >= 0 && (
                                <button
                                  className="ui-press pk-edit"
                                  aria-label={`優先${order + 1}を直す`}
                                  aria-expanded={editing === i}
                                  onClick={() => {
                                    setAdding(false);
                                    setEditing(editing === i ? null : i);
                                  }}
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
                                onChange={(patch) =>
                                  setHazards((items) => {
                                    const { item, restored } = editHazard(
                                      items[i],
                                      patch,
                                    );
                                    const next = items.map((old, j) =>
                                      i === j ? item : old,
                                    );
                                    // 書き換えた元のAIの候補は、選ばなかった側へ戻す。
                                    return restored
                                      ? [...next, restored]
                                      : next;
                                  })
                                }
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                    <section className="pk-checks" aria-label="現場で確かめること">
                      <h3>写真に写っていない場所・作業は職長が確かめる</h3>
                      {checks.length > 0 && (
                        <ul>
                          {checks.map((c) => (
                            <li key={c}>{c}</li>
                          ))}
                        </ul>
                      )}
                    </section>
                    {adding ? (
                      <fieldset className="pk-box pk-add">
                        <legend>自分で足す</legend>
                        <label htmlFor="pk-add-hazard">危険</label>
                        <InputWithVoice
                          id="pk-add-hazard"
                          voiceLabel="足す危険"
                          maxLength={30}
                          placeholder="例　脚立から落ちる"
                          value={addText.hazard}
                          onChange={(e) =>
                            setAddText((t) => ({
                              ...t,
                              hazard: clip(e.target.value, 30),
                            }))
                          }
                        />
                        <label htmlFor="pk-add-measure">対策</label>
                        <InputWithVoice
                          id="pk-add-measure"
                          voiceLabel="足す対策"
                          maxLength={30}
                          placeholder="例　二人で押さえて使う"
                          value={addText.measure}
                          onChange={(e) =>
                            setAddText((t) => ({
                              ...t,
                              measure: clip(e.target.value, 30),
                            }))
                          }
                        />
                        <div className="pk-row">
                          <button
                            className="ui-press"
                            disabled={
                              !shortText(addText.hazard) ||
                              !shortText(addText.measure)
                            }
                            onClick={addOwn}
                          >
                            足す
                          </button>
                          <button
                            className="ui-press"
                            onClick={() => setAdding(false)}
                          >
                            やめる
                          </button>
                        </div>
                      </fieldset>
                    ) : (
                      <button
                        className="ui-press pk-add-open"
                        onClick={() => {
                          setEditing(null);
                          setAdding(true);
                        }}
                      >
                        ＋自分で足す
                      </button>
                    )}
                    {next(
                      selected.length
                        ? `この${selected.length}組で進む`
                        : "1組以上選ぶ",
                      () => go(3),
                      !selected.length ||
                        !selected.every((i) => parseHazard(hazards[i])),
                    )}
                  </>
                )}
                {step === 3 && (
                  <div className="pk-inputs" inert={busy}>
                    <ParticipantInput
                      scope={scope ?? "sample"}
                      sample={sample}
                      signed={signedNames}
                      commit={signature}
                      onPending={setParticipantPending}
                      onInk={setInkPending}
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
                    <ol className="pk-confirm" aria-label="今回の組">
                      {selected.map((i) => {
                        const h = hazards[i];
                        if (!h) return null;
                        const mark = markOf(finalHazard(h), sample);
                        return (
                          <li key={i}>
                            <strong>
                              {h.hazard}
                              {mark && (
                                <i className="pk-mark" data-origin={h.origin}>
                                  {mark}
                                </i>
                              )}
                            </strong>
                            <span>{h.measure || blank}</span>
                            <small>{scoreLine(h)}</small>
                          </li>
                        );
                      })}
                    </ol>
                    <SkippedSerious items={skipped} />
                    <div className="pk-record-fields">
                      <label>
                        職長（確認者）
                        <input
                          maxLength={40}
                          autoComplete="name"
                          placeholder={signedNames[0] ?? "例　山田"}
                          value={leader}
                          onChange={(e) => setLeader(clip(e.target.value, 40))}
                        />
                      </label>
                      <label htmlFor="pk-goal">今日の行動目標</label>
                      <InputWithVoice
                        id="pk-goal"
                        voiceLabel="今日の行動目標"
                        maxLength={60}
                        value={goal ?? autoGoal}
                        onChange={(e) => setGoal(clip(e.target.value, 60))}
                      />
                      <label className="pk-check">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => setChecked(e.target.checked)}
                        />
                        内容を確かめました
                      </label>
                    </div>
                    {askCloud ? (
                      <>
                        <small>
                          顔写真とサインを含む記録をサーバーに3年保管します
                        </small>
                        {next(
                          busy ? "保存中…" : "同意して保存",
                          () => {
                            remember(
                              cloudConsentKey,
                              JSON.stringify({
                                version: cloudConsentVersion,
                                at: new Date().toISOString(),
                              }),
                            );
                            setCloudConsent(true);
                            finish(true);
                          },
                          cannotFinish,
                        )}
                        <button
                          className="ui-press"
                          disabled={busy || cannotFinish}
                          onClick={() => finish(false)}
                        >
                          この端末だけに保存
                        </button>
                      </>
                    ) : (
                      <>
                        {pro && cloud && !sample && (
                          <small>サーバーに保存</small>
                        )}
                        {next(
                          busy ? "保存中…" : "記録を作る",
                          () => finish(true),
                          cannotFinish,
                        )}
                      </>
                    )}
                  </div>
                )}
                {step === 4 && record && (
                  <>
                    <div className="pk-summary">
                      <small>
                        {record.workDate}　{placeText(record.areaLabel)}
                      </small>
                      <h3>{record.work}</h3>
                      <p>
                        {record.weather === "未確認"
                          ? "天気 未確認"
                          : record.weather}
                        {record.leader && <>　職長 {record.leader}</>}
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
                            <strong>
                              {h.hazard}
                              {markOf(h, record.sample) && (
                                <i className="pk-mark" data-origin={h.origin}>
                                  {markOf(h, record.sample)}
                                </i>
                              )}
                            </strong>
                            <p>{h.measure || blank}</p>
                            <small>{scoreLine(h)}</small>
                            <SimilarCase
                              key={record.id + i}
                              hazard={h.hazard}
                              work={record.work}
                              own={h.origin === "added"}
                            />
                          </div>
                        </div>
                      ))}
                      <SkippedSerious items={record.skipped ?? []} />
                      {record.goal && (
                        <p className="pk-goal">
                          <small>今日の行動目標</small>
                          <strong>{record.goal}</strong>
                        </p>
                      )}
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
                      {decisionLine(record) && (
                        <small>{decisionLine(record)}</small>
                      )}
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
                                  {
                                    cache: "no-store",
                                    signal: AbortSignal.timeout(70000),
                                  },
                                ).catch(() => {
                                  throw new Error(offlineMessage);
                                });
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
                    {cloudRetry && (
                      <button
                        className="ui-press"
                        disabled={busy}
                        onClick={retryCloud}
                      >
                        サーバーに保存し直す
                      </button>
                    )}
                    <button
                      className="ui-press"
                      onClick={() => handoff(record)}
                    >
                      KY用紙へ
                    </button>
                    <button
                      className="ui-press pk-primary"
                      disabled={busy}
                      onClick={() => nextKy()}
                    >
                      次のKY
                      <ChevronRight size={18} />
                    </button>
                  </>
                )}
                {step < 4 && (step > 1 || !scope) && (
                  <button
                    className="ui-press pk-back"
                    disabled={busy}
                    onClick={() => {
                      setParticipantPending(false);
                      setInkPending(false);
                      const here = step;
                      go(here - 1, "none");
                      // Keep the browser history in line with the on-screen step.
                      try {
                        if (window.history.state?.pkStep === here)
                          window.history.back();
                      } catch {}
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
