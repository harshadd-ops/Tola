"use client";

/**
 * Zero-Bloat Offline-First IndexedDB Signed-Event Outbox (`apps/web/src/lib/offlineOutbox.ts`).
 * Signs every draft locally with the persona's Ed25519 key (`signEventHashForPersona`),
 * persists to IndexedDB, and flushes idempotently to `/v1/sync` only flipping `synced: true`
 * on an HTTP 2xx response.
 */
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils.js";
import { deriveDemoKeypair, signEventHashForPersona, verifyEventSignature } from "@/lib/crypto";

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
  payload_hash_hex?: string;
  karigar_pubkey_hex?: string;
  karigar_sig_hex?: string;
}

export interface SignedOfflineDraft extends OfflineSignedDraft {
  payload_hash_hex: string;
  karigar_pubkey_hex: string;
  karigar_sig_hex: string;
}

export interface OutboxSyncResult {
  ok: boolean;
  syncedCount: number;
  pendingCount: number;
  message?: string;
  error?: string;
}

const DB_NAME = "tola_karigar_outbox_v1";
const STORE_NAME = "signed_drafts";

/**
 * Canonical sorted-key JSON string matching `services/ai-adk` `/v1/sync` hash verification.
 */
export function canonicalOfflineDraftJson(draft: OfflineSignedDraft): string {
  return JSON.stringify({
    event_id: draft.event_id,
    event_type: draft.event_type,
    fineness_ppt: Math.trunc(draft.fineness_ppt),
    karigar_id: draft.karigar_id,
    note: draft.note,
    pair_id: draft.pair_id,
    queued_at: draft.queued_at,
    shop_id: draft.shop_id,
    weight_mg: Math.trunc(draft.weight_mg),
  });
}

export function computeOfflineDraftHashHex(draft: OfflineSignedDraft): string {
  return bytesToHex(sha256(utf8ToBytes(canonicalOfflineDraftJson(draft))));
}

export function signOfflineDraft(draft: OfflineSignedDraft): SignedOfflineDraft {
  const payload_hash_hex = computeOfflineDraftHashHex(draft);
  const { pubkeyHex } = deriveDemoKeypair(draft.karigar_id);
  const karigar_sig_hex = signEventHashForPersona(draft.karigar_id, payload_hash_hex);
  return {
    ...draft,
    payload_hash_hex,
    karigar_pubkey_hex: pubkeyHex,
    karigar_sig_hex,
  };
}

export function verifyOfflineDraftSignature(draft: OfflineSignedDraft): boolean {
  if (!draft.payload_hash_hex || !draft.karigar_pubkey_hex || !draft.karigar_sig_hex) {
    return false;
  }
  const recomputedHash = computeOfflineDraftHashHex(draft);
  if (recomputedHash !== draft.payload_hash_hex.toLowerCase()) {
    return false;
  }
  return verifyEventSignature(draft.karigar_pubkey_hex, recomputedHash, draft.karigar_sig_hex);
}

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

async function putOutboxDraft(draft: SignedOfflineDraft): Promise<void> {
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

export async function enqueueOfflineDraft(draft: OfflineSignedDraft): Promise<SignedOfflineDraft> {
  const signed =
    draft.payload_hash_hex && draft.karigar_pubkey_hex && draft.karigar_sig_hex
      ? (draft as SignedOfflineDraft)
      : signOfflineDraft(draft);
  await putOutboxDraft(signed);
  return signed;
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

async function extractResponseError(res: Response, fallback: string): Promise<string> {
  try {
    const body = (await res.json()) as Record<string, unknown>;
    if (typeof body.detail === "string") return body.detail;
    if (body.detail && typeof body.detail === "object") {
      const d = body.detail as Record<string, unknown>;
      if (typeof d.detail === "string") return d.detail;
      if (typeof d.title === "string") return d.title;
    }
    if (typeof body.message === "string") return body.message;
    if (typeof body.error === "string") return body.error;
  } catch {
    // Non-JSON error body
  }
  return `${fallback} (HTTP ${res.status})`;
}

export async function syncOutboxNow(options?: {
  fetchFn?: typeof fetch;
}): Promise<OutboxSyncResult> {
  const fetchFn = options?.fetchFn ?? fetch;
  const items = await listOfflineDrafts();
  const unsynced = items.filter((i) => !i.synced);
  if (unsynced.length === 0) {
    return {
      ok: true,
      syncedCount: 0,
      pendingCount: 0,
      message: "Outbox already synced.",
    };
  }

  const signedItems: SignedOfflineDraft[] = [];
  for (const item of unsynced) {
    const signed =
      item.payload_hash_hex && item.karigar_pubkey_hex && item.karigar_sig_hex
        ? (item as SignedOfflineDraft)
        : signOfflineDraft(item);
    if (!item.payload_hash_hex || !item.karigar_pubkey_hex || !item.karigar_sig_hex) {
      await putOutboxDraft(signed);
    }
    signedItems.push(signed);
  }

  const idempotencyKey = `sync-${signedItems.map((i) => i.event_id).join(",")}`;

  try {
    const res = await fetchFn("/v1/sync", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({
        items: signedItems.map((i) => ({
          event_id: i.event_id,
          pair_id: i.pair_id,
          shop_id: i.shop_id,
          karigar_id: i.karigar_id,
          event_type: i.event_type,
          weight_mg: i.weight_mg,
          fineness_ppt: i.fineness_ppt,
          note: i.note,
          queued_at: i.queued_at,
          payload_hash_hex: i.payload_hash_hex,
          karigar_pubkey_hex: i.karigar_pubkey_hex,
          karigar_sig_hex: i.karigar_sig_hex,
        })),
      }),
    });

    if (res.ok) {
      let committedIds: Set<string> | null = null;
      try {
        const data = (await res.json()) as { committed?: Array<{ event_id?: string; id?: string }> };
        if (Array.isArray(data?.committed) && data.committed.length > 0) {
          committedIds = new Set(
            data.committed
              .map((c) => c.event_id ?? c.id)
              .filter((id): id is string => typeof id === "string" && id.length > 0),
          );
        }
      } catch {
        // 2xx with empty/non-JSON body still commits the batch
      }

      let syncedCount = 0;
      for (const item of signedItems) {
        if (!committedIds || committedIds.has(item.event_id)) {
          await putOutboxDraft({ ...item, synced: true });
          syncedCount += 1;
        }
      }
      const after = await listOfflineDrafts();
      const pendingCount = after.filter((r) => !r.synced).length;
      return {
        ok: true,
        syncedCount,
        pendingCount,
        message: `Synced ${syncedCount} Ed25519-signed draft(s) to /v1/sync.`,
      };
    }

    // Fallback cleanly to /v1/events only if /v1/sync route is not mounted on target server
    if (res.status === 404 || res.status === 405 || res.status === 501) {
      let syncedCount = 0;
      let lastError: string | undefined;
      for (const item of signedItems) {
        const evRes = await fetchFn("/v1/events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: item.event_id,
            pair_id: item.pair_id,
            karigar_id: item.karigar_id,
            event_type: item.event_type,
            weight_mg: item.weight_mg,
            fineness_ppt: item.fineness_ppt,
            note: item.note,
            timestamp: item.queued_at,
            karigar_sig: item.karigar_sig_hex,
          }),
        });
        if (evRes.ok) {
          await putOutboxDraft({ ...item, synced: true });
          syncedCount += 1;
        } else {
          lastError = await extractResponseError(evRes, "Fallback /v1/events sync failed");
        }
      }
      const after = await listOfflineDrafts();
      const pendingCount = after.filter((r) => !r.synced).length;
      if (pendingCount === 0) {
        return {
          ok: true,
          syncedCount,
          pendingCount: 0,
          message: `Synced ${syncedCount} draft(s) via /v1/events fallback.`,
        };
      }
      return {
        ok: false,
        syncedCount,
        pendingCount,
        error: lastError ?? "Some offline drafts could not be synced.",
      };
    }

    const errMsg = await extractResponseError(res, "Outbox sync rejected by /v1/sync");
    return {
      ok: false,
      syncedCount: 0,
      pendingCount: unsynced.length,
      error: errMsg,
    };
  } catch (err) {
    return {
      ok: false,
      syncedCount: 0,
      pendingCount: unsynced.length,
      error: err instanceof Error ? err.message : "Network error while syncing outbox",
    };
  }
}

export async function markOutboxAllSynced(): Promise<number> {
  const items = await listOfflineDrafts();
  const unsynced = items.filter((i) => !i.synced);
  for (const item of unsynced) {
    const signed =
      item.payload_hash_hex && item.karigar_pubkey_hex && item.karigar_sig_hex
        ? (item as SignedOfflineDraft)
        : signOfflineDraft(item);
    await putOutboxDraft({ ...signed, synced: true });
  }
  return unsynced.length;
}
