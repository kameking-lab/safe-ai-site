import { expiresAt, type PhotoRecord } from "./photo-ky";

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
