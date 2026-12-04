"use client";

/**
 * Zero-Bloat Offline-First IndexedDB Signed-Event Outbox (`apps/web/src/lib/offlineOutbox.ts`).
 * Keeps `/karigar` well inside the `<= 180 KB` gzipped JS budget while supporting true offline
 * persistence and idempotent `/v1/sync` flushing when 2G/4G returns.
 */

export interface OfflineSignedDraft {
  event_id: string;
  pair_id: string;
  shop_id: string;
  karigar_id: string;
  event_type: "ISSUE" | "RETURN" | "DISPUTE_OPEN";
  weight_mg: number;
  fineness_ppt: number;
  note: string;
  queued_at: string;
  synced: boolean;
}

const DB_NAME = "tola_karigar_outbox_v1";
const STORE_NAME = "signed_drafts";

function openOutboxDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "event_id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function enqueueOfflineDraft(draft: OfflineSignedDraft): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  const db = await openOutboxDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(draft);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function listOfflineDrafts(): Promise<OfflineSignedDraft[]> {
  if (typeof indexedDB === "undefined") return [];
  const db = await openOutboxDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => {
      db.close();
      resolve((req.result as OfflineSignedDraft[]) ?? []);
    };
    req.onerror = () => {
      db.close();
      reject(req.error);
    };
  });
}

export async function markOutboxAllSynced(): Promise<number> {
  const items = await listOfflineDrafts();
  const unsynced = items.filter((i) => !i.synced);
  for (const item of unsynced) {
    await enqueueOfflineDraft({ ...item, synced: true });
  }
  return unsynced.length;
}
