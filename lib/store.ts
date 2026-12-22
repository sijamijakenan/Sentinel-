"use client";
/**
 * Offline-first store. Reads are synchronous from memory, writes go to IndexedDB
 * first, then to the server. Everything keyed by (collection, id), last write wins.
 */
import { useSyncExternalStore } from "react";
import type { Collection } from "./collections";

export interface Rec<T = Record<string, unknown>> { collection: Collection; id: string; data: T | null; updatedAt: number; deleted: boolean; dirty?: 0 | 1 }
export type Doc<T> = T & { id: string };
type Status = "idle" | "syncing" | "offline" | "error" | "signedout";

const mem = new Map<string, Rec>();
const cache = new Map<string, unknown>();
const subs = new Set<() => void>();
let version = 0, rev = 0, status: Status = "idle", lastSync = 0, timer: ReturnType<typeof setTimeout> | undefined, running = false;
let idb: IDBDatabase | null = null;
const key = (c: string, id: string) => c + "/" + id;
const bump = () => { version++; cache.clear(); subs.forEach((f) => f()); };

function open(): Promise<IDBDatabase> {
  return new Promise((ok, no) => {
    const r = indexedDB.open("sentinel", 1);
    r.onupgradeneeded = () => { r.result.createObjectStore("records"); r.result.createObjectStore("meta"); };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
}
function write(recs: Rec[], newRev?: number): Promise<void> {
  if (!idb) return Promise.resolve();
  return new Promise((ok, no) => {
    const t = idb!.transaction(["records", "meta"], "readwrite");
    for (const r of recs) t.objectStore("records").put(r, key(r.collection, r.id));
    if (newRev !== undefined) t.objectStore("meta").put(newRev, "rev");
    t.oncomplete = () => ok(); t.onerror = () => no(t.error);
  });
}
let ready: Promise<void> | null = null;
export function init(): Promise<void> {
  return (ready ??= (async () => {
    try {
      idb = await open();
      await new Promise<void>((ok, no) => {
        const t = idb!.transaction(["records", "meta"]);
        const a = t.objectStore("records").getAll(), b = t.objectStore("meta").get("rev");
        t.oncomplete = () => { (a.result as Rec[]).forEach((r) => mem.set(key(r.collection, r.id), r)); rev = (b.result as number) ?? 0; ok(); };
        t.onerror = () => no(t.error);
      });
      navigator.storage?.persist?.().catch(() => {});
    } catch { idb = null; }
    bump();
    addEventListener("online", () => sync());
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") sync(); });
  })());
}
export function put<T extends object>(collection: Collection, id: string, data: T) {
  const prev = mem.get(key(collection, id));
  const r: Rec = { collection, id, data: JSON.parse(JSON.stringify(data)), updatedAt: Math.max(Date.now(), (prev?.updatedAt ?? 0) + 1), deleted: false, dirty: 1 };
  mem.set(key(collection, id), r);
  bump();
  void write([r]);
  schedule();
}
export function patch<T extends object>(collection: Collection, id: string, part: Partial<T>) {
  put(collection, id, { ...(get(collection, id) ?? {}), ...part });
}
export function del(collection: Collection, id: string) {
  const prev = mem.get(key(collection, id));
  if (!prev) return;
  const r: Rec = { collection, id, data: null, updatedAt: Math.max(Date.now(), prev.updatedAt + 1), deleted: true, dirty: 1 };
  mem.set(key(collection, id), r);
  bump();
  void write([r]);
  schedule();
}
export function get<T>(collection: Collection, id: string): T | undefined {
  const r = mem.get(key(collection, id));
  return r && !r.deleted ? (r.data as T) : undefined;
}
export function all<T>(collection: Collection): Doc<T>[] {
  const hit = cache.get(collection);
  if (hit) return hit as Doc<T>[];
  const out: Doc<T>[] = [];
  for (const r of mem.values()) if (r.collection === collection && !r.deleted) out.push({ ...(r.data as T), id: r.id });
  cache.set(collection, out);
  return out;
}
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
/** Re-renders on any data change. */
export const useData = () => useSyncExternalStore(sub, () => version, () => 0);
export const syncInfo = () => ({ status, lastSync, pending: [...mem.values()].filter((r) => r.dirty).length });
const setStatus = (s: Status) => { if (s !== status) { status = s; bump(); } };
function schedule() { clearTimeout(timer); timer = setTimeout(() => void sync(), 1200); }

export async function sync(): Promise<Status> {
  if (running) { schedule(); return status; }
  if (!navigator.onLine) { setStatus("offline"); return status; }
  running = true;
  setStatus("syncing");
  try {
    for (let more = true; more; ) {
      const batch = [...mem.values()].filter((r) => r.dirty).slice(0, 200);
      const res = await fetch("/api/sync", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ since: rev, changes: batch.map(({ dirty: _d, ...r }) => r) }),
      });
      if (res.status === 401) { setStatus("signedout"); return status; }
      if (!res.ok) throw new Error(String(res.status));
      const out = (await res.json()) as { records: Rec[]; rev: number; more: boolean };
      const touched: Rec[] = [];
      for (const b of batch) {
        const cur = mem.get(key(b.collection, b.id));
        if (cur && cur.updatedAt === b.updatedAt) { const c = { ...cur, dirty: 0 as const }; mem.set(key(b.collection, b.id), c); touched.push(c); }
      }
      for (const r of out.records) {
        const cur = mem.get(key(r.collection, r.id));
        if (!cur || (!cur.dirty && r.updatedAt >= cur.updatedAt) || r.updatedAt > cur.updatedAt) { const n = { ...r, dirty: 0 as const }; mem.set(key(r.collection, r.id), n); touched.push(n); }
      }
      rev = out.rev;
      await write(touched, rev);
      if (touched.length) bump();
      more = out.more || [...mem.values()].some((r) => r.dirty);
    }
    lastSync = Date.now();
    setStatus("idle"); bump();
  } catch { setStatus(navigator.onLine ? "error" : "offline"); } finally { running = false; }
  return status;
}
/** Removes every trace from this device. */
export async function wipe() {
  clearTimeout(timer);
  mem.clear(); rev = 0; bump();
  idb?.close(); idb = null; ready = null;
  await new Promise<void>((ok) => { const r = indexedDB.deleteDatabase("sentinel"); r.onsuccess = r.onerror = r.onblocked = () => ok(); });
}
export const uid = () => crypto.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2);
