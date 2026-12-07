import {
  expiresAt,
  parseHazard,
  type PhotoHazard,
  type PhotoParticipant,
  type PhotoRecord,
} from "./photo-ky";

type Summary = Pick<PhotoRecord, "id" | "createdAt" | "workDate" | "areaLabel">;
async function connect(scope: string) {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open("ky-photo:" + scope, 2);
    req.onupgradeneeded = () => {
      const store = req.result.objectStoreNames.contains("records")
        ? req.transaction!.objectStore("records")
        : req.result.createObjectStore("records", { keyPath: "id" });
      store.createIndex("summary", ["createdAt", "workDate", "areaLabel"]);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function transact<T>(
  scope: string,
  action: (store: IDBObjectStore) => () => T,
) {
  const db = await connect(scope);
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction("records", "readwrite");
      const result = action(tx.objectStore("records"));
      tx.oncomplete = () => resolve(result());
      tx.onabort = () => reject(tx.error);
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
export const putLocalPhoto = (scope: string, r: PhotoRecord) =>
  transact(scope, (s) => {
    s.put(r);
    return () => undefined;
  });
export const deleteLocalPhoto = (scope: string, id: string) =>
  transact(scope, (s) => {
    s.delete(id);
    return () => undefined;
  });
export async function getLocalPhoto(
  scope: string,
  id: string,
): Promise<PhotoRecord | null> {
  return transact(scope, (store) => {
    const req = store.get(id);
    let row: PhotoRecord | null = null;
    req.onsuccess = () => {
      if (!req.result) return;
      if (expiresAt(req.result.createdAt) <= new Date().toISOString())
        store.delete(id);
      else row = req.result;
    };
    return () => row;
  });
}
export function localPhotos(scope: string): Promise<Summary[]> {
  return transact(scope, (store) => {
    const now = new Date().toISOString(),
      rows: Summary[] = [];
    const req = store.index("summary").openKeyCursor(null, "prev");
    req.onsuccess = () => {
      const cursor = req.result;
      if (!cursor) return;
      const [createdAt, workDate, areaLabel] = cursor.key as string[],
        id = String(cursor.primaryKey);
      if (expiresAt(createdAt) <= now) store.delete(id);
      else rows.push({ id, createdAt, workDate, areaLabel });
      cursor.continue();
    };
    return () => rows;
  });
}

// The in-progress KY lives in its own database so reloads and Back keep it.
export type PhotoDraft = {
  savedAt: string;
  step: number;
  areaId: string;
  placeLabel: string;
  date: string;
  weather: string;
  description: string;
  photo: string;
  faces: number | null | undefined;
  work: string;
  hazards: PhotoHazard[];
  selected: number[];
  participants: PhotoParticipant[];
  analysisKey: string;
  /** 職長（確認者）の入力途中の値。 */
  leader?: string;
  /** 手で直した行動目標。null は優先1の対策から自動。 */
  goal?: string | null;
  /** 現場で確かめること（点数なし、0〜2行）。 */
  checks?: string[];
  enteredNames?: string[];
};
export const DRAFT_TTL_MS = 24 * 60 * 60 * 1000;
async function draftRun<T>(
  scope: string,
  action: (store: IDBObjectStore) => () => T,
) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open("ky-photo-draft:" + scope, 1);
    req.onupgradeneeded = () => req.result.createObjectStore("draft");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction("draft", "readwrite");
      const result = action(tx.objectStore("draft"));
      tx.oncomplete = () => resolve(result());
      tx.onabort = () => reject(tx.error);
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
export function validPhotoDraft(
  raw: unknown,
  now = Date.now(),
): PhotoDraft | null {
  if (!raw || typeof raw !== "object") return null;
  const d = raw as Partial<PhotoDraft>;
  const text = (v: unknown): v is string => typeof v === "string";
  const saved = Date.parse(String(d.savedAt));
  if (
    !Number.isFinite(saved) ||
    now - saved > DRAFT_TTL_MS ||
    saved > now + 60_000 ||
    !Number.isInteger(d.step) ||
    d.step! < 1 ||
    d.step! > 3 ||
    ![
      d.areaId,
      d.placeLabel,
      d.date,
      d.weather,
      d.description,
      d.photo,
      d.work,
      d.analysisKey,
    ].every(text) ||
    !Array.isArray(d.hazards) ||
    (d.step! > 1 && !d.hazards.length) ||
    !Array.isArray(d.selected) ||
    !Array.isArray(d.participants)
  )
    return null;
  const hazards = d.hazards.map(parseHazard);
  if (!hazards.every(Boolean)) return null;
  const selected = d.selected.filter(
    (i) => Number.isInteger(i) && i >= 0 && i < hazards.length,
  );
  const participants = d.participants.filter(
    (p): p is PhotoParticipant =>
      !!p &&
      text(p.name) &&
      ((p.kind === "check" && p.image === "") ||
        ((p.kind === "sign" || p.kind === "face") && text(p.image) && p.image.startsWith("data:image/"))),
  );
  const { leader, goal, checks, enteredNames, ...rest } = d as PhotoDraft;
  return {
    ...rest,
    checks: Array.isArray(checks)
      ? checks.filter((c): c is string => text(c) && !!c.trim()).slice(0, 2)
      : [],
    enteredNames: Array.isArray(enteredNames) ? enteredNames.filter((name) => text(name) && !!name.trim() && name.length <= 40).slice(0, 50) : [],
    ...(text(leader) ? { leader: leader.slice(0, 40) } : {}),
    ...(text(goal) ? { goal: goal.slice(0, 60) } : {}),
    faces:
      d.faces === null || typeof d.faces === "number" ? d.faces : undefined,
    hazards: hazards as PhotoHazard[],
    selected: [...new Set(selected)].slice(0, 3),
    participants,
    step: d.step === 3 && !selected.length ? 2 : d.step!,
  };
}
export const putPhotoDraft = (scope: string, draft: PhotoDraft) =>
  draftRun(scope, (s) => {
    s.put(draft, "current");
    return () => undefined;
  });
export const clearPhotoDraft = (scope: string) =>
  draftRun(scope, (s) => {
    s.delete("current");
    return () => undefined;
  });
export function getPhotoDraft(scope: string): Promise<PhotoDraft | null> {
  return draftRun(scope, (s) => {
    const req = s.get("current");
    let row: PhotoDraft | null = null;
    req.onsuccess = () => {
      row = validPhotoDraft(req.result);
      if (!row && req.result) s.delete("current");
    };
    return () => row;
  });
}
