"use client";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Camera,
  Check,
  ChevronRight,
  Files,
  ImagePlus,
  Volume2,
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
import { kyInputSourceLabel, LAST_SAFETY_AREA_KEY, LOCAL_KY_SCOPE, mergeKyPairs, workKyPairs, type KyInputMode } from "@/lib/ky/creator";
import { fetchKyWeatherPrefill } from "@/lib/ky/weather-prefill-v2";
import {
  actionGoal,
  addedHazard,
  blank,
  editHazard,
  finalHazard,
  parseHazard,
  parsePhotoAnalysis,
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
import { jpegData, loadPhoto, placeText, redrawImage } from "@/lib/ky/photo-image";
import { sampleChecks, sampleHazards, sampleNames, sampleWork } from "@/lib/ky/photo-sample";
import {
  InputWithVoice,
  TextareaWithVoice,
} from "@/components/voice-input-field";
import { PhotoEditor } from "./photo-editor";
import { HazardFields } from "./hazard-fields";
import { ParticipantInput, type SignatureCommit } from "./participant";
import { PhotoHistory } from "./history";
import { SkippedSerious } from "./skipped";
import "./photo.css";

const headings = ["今日の作業を教えてください", "危険と対策を選ぶ", "みんなで読み上げて確認", "KY用紙ができました"];
const progressLabels = ["入れる", "選ぶ", "確認", "完成"];
const commonWork = ["足場の組立", "高所作業車", "玉掛け・クレーン"];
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
  initialMode = null,
  initialAreaId = null,
  initialHistory = false,
}: {
  scope: string | null;
  pro: boolean;
  cloud: boolean;
  initialMode?: KyInputMode;
  initialAreaId?: string | null;
  initialHistory?: boolean;
}) {
  const [step, setStep] = useState(1),
    [sample, setSample] = useState(false),
    [history, setHistory] = useState(initialHistory);
  const [draftReady, setDraftReady] = useState(false);
  const [draftFailed, setDraftFailed] = useState(false);
  const [previousWork, setPreviousWork] = useState("");
  const [previousNames, setPreviousNames] = useState<string[]>([]);
  const [enteredNames, setEnteredNames] = useState<string[]>([]);
  const [member, setMember] = useState("");
  const [query, setQuery] = useState(""),
    [areaId, setAreaId] = useState(initialAreaId ?? ""),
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
  const deviceScope = scope ?? LOCAL_KY_SCOPE;
  const workKey = "ky-creator:last-work:" + deviceScope;
  const rosterKey = "ky-creator:last-members:" + deviceScope;
  const key = "ky-photo:areas:" + deviceScope,
    area = officialAreaCandidateById(areaId);
  const cloudConsentKey = "ky-photo:cloud-consent:" + (scope ?? "sample");
  const leaderKey = "ky-photo:leader:" + (scope ?? "sample");
  const persist = !sample;
  const analysisKey = photo + "\n" + description.trim();
  const reuse = hazards.length > 0 && analysisKey === lastKey;
  useEffect(() => {
    let live = true;
    void localPhotos(deviceScope).catch(() => {});
    if (!scope) {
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
    const safetyArea = stored(LAST_SAFETY_AREA_KEY);
    const first = initialAreaId || (safetyArea && officialAreaCandidateById(safetyArea) ? safetyArea : "") || local[0] || "";
    setAreaId(first);
    setPreviousWork(stored(workKey) ?? "");
    try {
      const names: unknown = JSON.parse(stored(rosterKey) ?? stored("ky-photo:names:" + deviceScope) ?? "[]");
      if (Array.isArray(names)) setPreviousNames(names.filter((name): name is string => shortText(name, 40)).slice(0, 50));
    } catch {}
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
        setPlaceLabel(labels.find((v) => v.id === first)?.label ?? "");
      }
    } catch {}
    setPlaces(local);
    setLoadingPlaces(!first && pro && cloud);
    setLeader(stored(leaderKey) ?? "");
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
  }, [key, cloudConsentKey, leaderKey, pro, cloud, scope, deviceScope, initialAreaId, workKey, rosterKey]);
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
            r.snapshot.windSpeedMs !== null ? "風 " + r.snapshot.windSpeedMs + "m/s" : null,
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
    setEnteredNames([]);
    setMember("");
    setParticipantPending(false);
    setInkPending(false);
    pendingAnalysis.current = null;
    if (persist) void clearPhotoDraft(deviceScope).catch(() => {});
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
    const first = 1;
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
    let live = true;
    getPhotoDraft(deviceScope)
      .then((d) => {
        const v = view.current;
        if (!live || !d || v.step > 1 || v.hazards) return;
        if (d.areaId && !officialAreaCandidateById(d.areaId)) return;
        if (d.areaId && !initialAreaId) setAreaId(d.areaId);
        if (!initialAreaId) setPlaceLabel(d.placeLabel);
        setDate(d.date);
        setDescription(d.description);
        setPhoto(d.photo);
        setFaces(d.faces);
        setWork(d.work);
        setHazards(d.hazards);
        setChecks(d.checks ?? []);
        setSelected(d.selected);
        setPeople(d.participants);
        setEnteredNames(d.enteredNames ?? []);
        setLastKey(d.analysisKey);
        if (d.leader !== undefined) setLeader(d.leader);
        if (d.goal !== undefined) setGoal(d.goal);
        for (let s = 2; s <= d.step; s++) pushStep(s);
        if (d.step > 1) go(d.step, "none");
      })
      .catch(() => {})
      .finally(() => { if (live) setDraftReady(true); });
    return () => {
      live = false;
    };
    // Runs once per signed-in scope; later edits are saved, not restored.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deviceScope, initialAreaId]);
  useEffect(() => {
    if (!persist || !draftReady || step > 3 || (!description.trim() && !photo && !hazards.length)) return;
    const timer = setTimeout(() => {
      void putPhotoDraft(deviceScope, {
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
        enteredNames,
        analysisKey: lastKey,
        leader,
        goal,
      }).then(() => setDraftFailed(false), () => setDraftFailed(true));
    }, 400);
    return () => clearTimeout(timer);
  }, [
    persist,
    deviceScope,
    draftReady,
    enteredNames,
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
    remember(LAST_SAFETY_AREA_KEY, id);
    remember(LAST_SAFETY_AREA_KEY + ":scope", "municipality");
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
      if (!sample && !photo) {
        if (!description.trim()) return;
        const candidates = mergeKyPairs(workKyPairs(description, snapshot?.value ?? null), []);
        setHazards(candidates);
        setWork(description.trim());
        setChecks([]);
        setSelected(candidates.slice(0, 3).map((_, index) => index));
        setEditing(null);
        setAdding(false);
        setGoal(null);
        setLastKey(analysisKey);
        go(2);
        return;
      }
      if (!sample) {
        if (!scope) throw new Error("写真から候補を出すにはログインしてください。");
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
      const original = analysis.hazards.map((hazard): PhotoHazard => ({
        ...hazard, origin: "ai", inputSource: "photo", reason: "写真で確認した作業の状況から",
      }));
      const candidates = mergeKyPairs(original, sample ? [] : workKyPairs(description || analysis.work, snapshot?.value ?? null));
      setHazards(candidates);
      setWork(analysis.work);
      setChecks(analysis.checks);
      setAnalysisFailed(false);
      setEditing(null);
      setAdding(false);
      setGoal(null);
      setSelected(candidates.slice(0, 3).map((_, index) => index));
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
      await putLocalPhoto(deviceScope, r);
      return true;
    } catch {
      return false;
    }
  }
  function finish(useCloud: boolean) {
    if (
      lock.current ||
      (photo && !area) ||
      !selected.length ||
      selected.length > 3 ||
      participantPending ||
      !checked
    )
      return;
    // A signature still waiting for its next stroke is taken as it is.
    const committed = inkPending ? (signature.current?.() ?? null) : null;
    const participants = committed ? [...people.filter((p) => p.name !== committed.name), committed] : people;
    if (!participants.length) return;
    if (committed) setPeople(participants);
    const items = selected.map((i) => finalHazard(hazards[i]));
    const skipped = skippedSerious(hazards, selected);
    const decidedBy = leader.trim() || participants[0].name;
    const goalText = (goal ?? goalOf(items[0])).trim();
    if (!sample && leader.trim()) remember(leaderKey, decidedBy);
    if (photo && !selected.every((index) => hazards[index]?.measure.trim())) return;
    const r: PhotoRecord = {
      id: crypto.randomUUID(),
      areaId,
      areaLabel: placeLabel || area?.label || "未入力",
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
      else if (pro && cloud && useCloud && !!area && shortText(work)) {
        try {
          await saveCloud(r);
        } catch {
          retry = true;
          note = (await saveLocal(r)) ? cloudFailMessage : localFailMessage;
        }
      } else if (!(await saveLocal(r))) note = localFailMessage;
      if (!sample) {
        if (note !== localFailMessage) {
          remember(workKey, r.work);
          const names = participants.map(({ name }) => name);
          remember(rosterKey, JSON.stringify(names));
          setPreviousWork(r.work);
          setPreviousNames(names);
        }
        void clearPhotoDraft(deviceScope).catch(() => {});
      }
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
  function analyzeTextOnly() {
    setPhoto("");
    setFaces(undefined);
    setAnalysisFailed(false);
    const candidates = mergeKyPairs(workKyPairs(description, snapshot?.value ?? null), []);
    setHazards(candidates);
    setWork(description.trim());
    setChecks([]);
    setGoal(null);
    setSelected(candidates.slice(0, 3).map((_, index) => index));
    setLastKey("\n" + description.trim());
    go(2);
  }
  function confirmMember(name: string) {
    if (people.some((p) => p.name === name)) {
      setPeople((current) => current.filter((p) => p.name !== name));
    } else {
      setPeople((current) => [...current, { name, kind: "check", image: "" }]);
    }
  }
  function addMember() {
    const name = member.trim();
    if (!shortText(name, 40) || (roster.length >= 50 && !roster.includes(name))) return;
    if (!enteredNames.includes(name)) setEnteredNames((current) => [...current, name]);
    if (!people.some((p) => p.name === name)) confirmMember(name);
    setMember("");
  }
  function speakPairs() {
    if (!("speechSynthesis" in window)) {
      setMessage("この端末では読み上げを利用できません。");
      return;
    }
    window.speechSynthesis.cancel();
    const text = selected.map((index) => `${hazards[index].hazard}。対策は、${hazards[index].measure}。`).join("");
    const message = new SpeechSynthesisUtterance(text);
    message.lang = "ja-JP";
    window.speechSynthesis.speak(message);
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
  const cloudSave = !!(photo && area && pro && cloud && !sample);
  const askCloud = cloudSave && !cloudConsent;
  const cannotFinish =
    participantPending || (!people.length && !inkPending) || !checked || (!!photo && !area);
  const autoGoal = hazards[selected[0]] ? goalOf(hazards[selected[0]]) : "";
  const skipped = skippedSerious(hazards, selected);
  const signedNames = people.map((p) => p.name);
  const roster = [...new Set([...(sample ? sampleNames : previousNames), ...enteredNames, ...signedNames])];
  return (
    <div className="photo-ky" data-ky-creator ref={top} tabIndex={-1}>
      <header>
        <div className="pk-symbol">
          <Camera size={26} />
        </div>
        <h1>KYを作る</h1>
        {step < 4 && !history && !sample && <small>{draftFailed ? "下書きを保存できませんでした" : "自動で下書き保存"}</small>}
        {!history && step === 1 && (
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
          {progressLabels.map((label, i) => (
            <span key={label} data-active={i < step}>{["①", "②", "③", "④"][i]}{label}</span>
          ))}
        </div>
      )}
      <div className="pk-content">
        {history ? (
          <>
            <PhotoHistory
              scope={deviceScope}
              cloud={!!scope && cloud}
              pro={pro}
              onOpen={(r) => {
                setRecord(r);
                setCloudRetry(false);
                setSnapshot(null);
                setHistory(false);
                go(4);
              }}
            />
            <Link href="/ky/drafts" className="pk-textlink">これまでのKY用紙・下書き</Link>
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
                <div className="pk-heading">
                  {sample && <small>見本</small>}
                  <h2 ref={heading} tabIndex={-1}>{headings[step - 1]}</h2>
                  {step === 2 && <p>重い順に並べ、上の3つを選んであります。タップで外す・文を直せます。</p>}
                </div>
                {step === 1 && (
                  <div className="pk-inputs" inert={busy} aria-busy={busy}>
                    <button
                      type="button"
                      className="ui-press pk-context"
                      aria-expanded={editingPlace}
                      onClick={() => setEditingPlace(!editingPlace)}
                    >
                      <span>
                        {new Intl.DateTimeFormat("ja-JP", { month: "numeric", day: "numeric", weekday: "short", timeZone: "Asia/Tokyo" }).format(new Date(date + "T00:00:00+09:00"))}
                        {"　"}{placeLabel || area?.label || (loadingPlaces ? "場所を読み込み中…" : "場所を選ぶ")}
                        {area && <>　{weather === "未確認" ? "天気 未確認" : weather}</>}
                      </span>
                      <span>変える</span>
                    </button>
                    <p>写真・文章・声のどれか1つで始められます。</p>
                    {editingPlace && (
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
                            type="button" onClick={() => void saveArea(a.id)}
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
                        {date && (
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
                    {scope || sample ? (
                      <PhotoEditor sample={sample} initial={photo} onReady={onPhoto} onBusy={setBusy} />
                    ) : (
                      <div className="pk-row pk-pickers">
                        <Link className="pk-primary ui-press" href="/auth/signin?callbackUrl=%2Fky%3Fmode%3Dphoto"><Camera size={20} />写真を撮る</Link>
                        <Link className="ui-press pk-picker" href="/auth/signin?callbackUrl=%2Fky%3Fmode%3Dphoto"><ImagePlus size={18} />写真を選ぶ</Link>
                      </div>
                    )}
                    {!sample && <small>写真は無料で1日1回（ログイン）。顔は自動でぼかせます。</small>}
                    <div className="pk-description" data-input-mode={initialMode ?? undefined}>
                      <label htmlFor="ky-work-description">作業の内容</label>
                      <TextareaWithVoice
                        id="ky-work-description"
                        voiceLabel="作業の内容"
                        value={description}
                        maxLength={500}
                        rows={4}
                        autoFocus={initialMode === "text" || initialMode === "voice"}
                        placeholder="例：2階の外壁を足場の上で塗装します。下で材料を混ぜる人もいます。"
                        onChange={(e) => setDescription(clip(e.target.value, 500))}
                      />
                    </div>
                    <div>
                      <strong>よく使う作業から選ぶ</strong>
                      <div className="pk-row pk-presets">
                        {commonWork.map((item) => (
                          <button type="button" className="ui-press" key={item} onClick={() => setDescription(item)}>{item}</button>
                        ))}
                        {previousWork && !sample && <button className="ui-press" onClick={() => setDescription(previousWork)}>前回の作業</button>}
                      </div>
                    </div>
                    {photo && !sample && !reuse && <>
                      {faces !== undefined && (
                        <small role="status" className="pk-faces">
                          {faces === null ? faceFailMessage : faces ? `顔 ${faces}つをぼかしました` : "顔は見つかりませんでした"}
                        </small>
                      )}
                      <small>写真はGoogle Geminiで処理します（<Link href="/privacy" className="underline">プライバシー</Link>）</small>
                    </>}
                    {next(busy ? "準備中…" : "危険と対策の候補を出す", () => void analyze(), !photo && !description.trim() && !sample)}
                    {photo && !sample && description.trim() && (
                      <button className="ui-press pk-fallback" onClick={analyzeTextOnly}>
                        {analysisFailed ? "文章だけで候補を出す" : "写真を使わず候補を出す"}
                      </button>
                    )}
                    {!sample && <button className="pk-textlink" onClick={startSample}>見本で試す</button>}
                    <small>候補は下書きです。採用するかは現場で決めます。</small>
                  </div>
                )}
                {step === 2 && (
                  <>
                    <div className="pk-work-summary">
                      {photo && <Image src={photo} alt="作業の写真" width={68} height={52} unoptimized />}
                      <p>{description.trim() || work}</p>
                      <small role="status">{selected.length}つ選択中</small>
                    </div>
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
                                  <small>対策：{h.measure || blank}</small>
                                  <span className="pk-candidate-labels">
                                    {h.severity && <i className="pk-mark" data-origin={h.severity === 3 ? "serious" : undefined}>
                                      危険度 {h.severity === 3 ? "高" : h.severity === 2 ? "中" : "低"}
                                    </i>}
                                    {h.inputSource && <i className="pk-mark">{kyInputSourceLabel[h.inputSource]}</i>}
                                  </span>
                                  {h.reason && <small>{h.reason}</small>}
                                </span>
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
                    {!!checks.length && <section className="pk-checks" aria-label="現場で確かめること">
                      <h3>写真に写っていない場所・作業は職長が確かめる</h3>
                      {checks.length > 0 && (
                        <ul>
                          {checks.map((c) => (
                            <li key={c}>{c}</li>
                          ))}
                        </ul>
                      )}
                    </section>}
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
                        ＋ 自分で足す（声でも可）
                      </button>
                    )}
                    <small>候補のもと：{photo || sample ? "写真のAI判定、" : ""}厚生労働省の災害事例と事故の型、今日の天気。</small>
                    {next(
                      selected.length
                        ? `この${selected.length}つでみんなに確認`
                        : "1組以上選ぶ",
                      () => go(3),
                      !selected.length ||
                        !selected.every((i) => hazards[i]?.measure.trim() && parseHazard(hazards[i])),
                    )}
                  </>
                )}
                {step === 3 && (
                  <div className="pk-inputs" inert={busy}>
                    <div className="pk-group-heading">
                      <strong>今日の危険と対策（{selected.length}つ）</strong>
                      <button type="button" onClick={speakPairs}><Volume2 size={18} />読み上げ</button>
                    </div>
                    <ol className="pk-confirm" aria-label="今日の危険と対策">
                      {selected.map((index) => {
                        const pair = hazards[index];
                        return <li key={index}><strong>{pair.hazard}</strong><span>→ {pair.measure}</span></li>;
                      })}
                    </ol>
                    <label htmlFor="pk-goal">今日の行動目標（指差し呼称）</label>
                    <InputWithVoice id="pk-goal" voiceLabel="今日の行動目標" maxLength={60}
                      value={goal ?? autoGoal} onChange={(e) => setGoal(clip(e.target.value, 60))} />
                    <div className="pk-group-heading">
                      <strong>参加者（タップで確認済み）</strong>
                      <small>{people.length} / {roster.length} 人</small>
                    </div>
                    <div className="pk-row pk-presets">
                      {roster.map((name) => (
                        <button type="button" key={name} aria-pressed={signedNames.includes(name)} onClick={() => confirmMember(name)}>
                          {signedNames.includes(name) && <Check size={16} aria-hidden="true" />}{name}
                        </button>
                      ))}
                    </div>
                    <div className="pk-add-member">
                      <InputWithVoice id="ky-crew-member" aria-label="参加者を追加" value={member} maxLength={40}
                        onChange={(e) => setMember(e.target.value)} onKeyDown={(e) => {
                          if (e.key === "Enter") { e.preventDefault(); addMember(); }
                        }} />
                      <button type="button" disabled={!member.trim() || roster.length >= 50} onClick={addMember}>＋ 追加</button>
                    </div>
                    <details className="pk-box">
                      <summary>サインを集める</summary>
                      <ParticipantInput scope={deviceScope} sample={sample} signed={signedNames}
                        commit={signature} onPending={setParticipantPending} onInk={setInkPending}
                        onAdd={(person) => setPeople((current) => [...current.filter(({ name }) => name !== person.name), person])} />
                    </details>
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
                      <label className="pk-check">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => setChecked(e.target.checked)}
                        />
                        内容を確かめました
                      </label>
                    </div>
                    {photo && !area && <button onClick={() => { setEditingPlace(true); go(1); }}>写真の記録に場所を入れる</button>}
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
                        {cloudSave && (
                          <small>サーバーに保存</small>
                        )}
                        {next(
                          busy ? "保存中…" : "確認できた・KY用紙にする",
                          () => finish(cloudSave),
                          cannotFinish,
                        )}
                      </>
                    )}
                  </div>
                )}
                {step === 4 && record && (
                  <>
                    {!sample && message !== localFailMessage && <small>記録に保存しました（3年）</small>}
                    <div className="pk-summary" data-ky-paper>
                      <div className="pk-group-heading">
                        <h3>危険予知活動（KY）記録</h3><time dateTime={record.workDate}>{record.workDate}</time>
                      </div>
                      <dl className="pk-sheet">
                        <dt>場所</dt><dd>{placeText(record.areaLabel)}</dd>
                        <dt>天気</dt><dd>{record.weather}</dd>
                        <dt>作業</dt><dd>{record.work}</dd>
                        <dt>危険と対策</dt><dd><ol>{record.items.map((pair, i) => (
                          <li key={i}>{i + 1}. {pair.hazard} → {pair.measure}</li>
                        ))}</ol></dd>
                        <dt>行動目標</dt><dd>{record.goal || blank}</dd>
                        <dt>参加者</dt><dd>{record.participants.map(({ name }) => name).join("・")}</dd>
                        <dt>職長</dt><dd>{record.leader || blank}</dd>
                      </dl>
                      {record.photo && <Image unoptimized width={320} height={180} className="pk-site" src={record.photo} alt="KYの現場写真" />}
                      {record.participants.some((p) => p.image) && (
                        <div className="pk-people">
                          {record.participants.filter((p) => p.image).map((person, i) => (
                            <figure key={i}><Image unoptimized width={320} height={180} className="pk-avatar" src={person.image}
                              alt={person.kind === "sign" ? "手書きサイン" : "顔写真"} /><figcaption>{person.name}</figcaption></figure>
                          ))}
                        </div>
                      )}
                      <SkippedSerious items={record.skipped ?? []} />
                    </div>
                    <div className="pk-row pk-export">
                      {(["PDF保存", "印刷", "送る"] as const).map((label) => (
                        <button className={`ui-press ${label === "PDF保存" ? "pk-primary" : ""}`} key={label} disabled={busy}
                          onClick={() => void action(async () => {
                            const { exportPhoto, sharePhoto } = await import("@/lib/ky/photo-pdf");
                            const storedRemotely = [record.photo, ...record.participants.map((person) => person.image)]
                              .some((image) => image && !image.startsWith("data:"));
                            let printable = record;
                            if (storedRemotely) {
                              const response = await fetch(api + "?id=" + record.id, {
                                cache: "no-store", signal: AbortSignal.timeout(70000),
                              }).catch(() => { throw new Error(offlineMessage); });
                              if (!response.ok) throw new Error("保存した記録から開き直してください。");
                              printable = (await response.json()).record;
                            }
                            if (label === "送る") await sharePhoto(printable);
                            else await exportPhoto(printable, label === "印刷");
                          })}>{label}</button>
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
                    <button className="ui-press" disabled={busy} onClick={() => {
                      nextKy();
                      setDate(jstDateTimeParts(new Date(Date.now() + 86_400_000)).date);
                      setDescription(record.work);
                    }}>明日も同じ作業でKYを作る <ChevronRight size={18} /></button>
                    <button className="ui-press" onClick={() => setHistory(true)}>これまでのKY記録 <ChevronRight size={18} /></button>
                    <button className="pk-textlink" disabled={busy} onClick={() => void action(async () => {
                      let reusedPhoto = record.photo;
                      if (reusedPhoto && !reusedPhoto.startsWith("data:")) {
                        const image = await loadPhoto(reusedPhoto);
                        reusedPhoto = jpegData(redrawImage(image, image.width, image.height));
                      }
                      setRecord(null);
                      setDescription(record.work);
                      setWork(record.work);
                      setAreaId(record.areaId);
                      setPlaceLabel(record.areaLabel);
                      setDate(record.workDate);
                      setPhoto(reusedPhoto);
                      setPeople([]);
                      setEnteredNames(record.participants.map(({ name }) => name));
                      setLeader(record.leader ?? "");
                      setGoal(record.goal ?? null);
                      setHazards(record.items);
                      setSelected(record.items.map((_, i) => i));
                      setLastKey(reusedPhoto + "\n" + record.work);
                      go(2);
                    })}>このKYを編集</button>
                  </>
                )}
                {step > 1 && step < 4 && (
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
        {message && (
          <p role="status" className="pk-message">
            {message}
          </p>
        )}
      </div>
    </div>
  );
}
