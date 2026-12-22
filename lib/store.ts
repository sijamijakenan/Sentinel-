"use client";
/**
 * On-device store. Reads are synchronous from memory, writes go to IndexedDB.
 * There is no account and nothing is ever sent to a server.
 */
import { useSyncExternalStore } from "react";
import { COLLECTIONS, type Collection } from "./collections";

export interface Rec<T = Record<string, unknown>> { collection: Collection; id: string; data: T | null; updatedAt: number; deleted: boolean }
export type Doc<T> = T & { id: string };

const mem = new Map<string, Rec>();
const cache = new Map<string, unknown>();
const subs = new Set<() => void>();
let version = 0, failed = false;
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
function write(recs: Rec[], replace = false): Promise<void> {
  if (!idb) return Promise.reject(new Error("storage"));
  return new Promise((ok, no) => {
    const t = idb!.transaction(["records"], "readwrite");
    if (replace) t.objectStore("records").clear();
    for (const r of recs) t.objectStore("records").put(r, key(r.collection, r.id));
    t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error);
  });
}
const save = (r: Rec) => write([r]).then(() => { if (failed) { failed = false; bump(); } }, () => { failed = true; bump(); });
let ready: Promise<void> | null = null;
export function init(): Promise<void> {
  return (ready ??= (async () => {
    try {
      idb = await open();
      await new Promise<void>((ok, no) => {
        const t = idb!.transaction(["records"]);
        const a = t.objectStore("records").getAll();
        t.oncomplete = () => { (a.result as Rec[]).forEach((r) => mem.set(key(r.collection, r.id), r)); ok(); };
        t.onerror = () => no(t.error);
      });
      navigator.storage?.persist?.().catch(() => {});
    } catch { idb = null; failed = true; }
    bump();
  })());
}
export function put<T extends object>(collection: Collection, id: string, data: T) {
  const prev = mem.get(key(collection, id));
  const r: Rec = { collection, id, data: JSON.parse(JSON.stringify(data)), updatedAt: Math.max(Date.now(), (prev?.updatedAt ?? 0) + 1), deleted: false };
  mem.set(key(collection, id), r);
  bump();
  void save(r);
}
export function patch<T extends object>(collection: Collection, id: string, part: Partial<T>) {
  put(collection, id, { ...(get(collection, id) ?? {}), ...part });
}
export function del(collection: Collection, id: string) {
  const prev = mem.get(key(collection, id));
  if (!prev) return;
  const r: Rec = { collection, id, data: null, updatedAt: Math.max(Date.now(), prev.updatedAt + 1), deleted: true };
  mem.set(key(collection, id), r);
  bump();
  void save(r);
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
/** False when the browser refuses to store data (private browsing, or storage is full). */
export const storageOk = () => !failed;

/** Everything on this device, in the backup file format. */
export const exportAll = () => JSON.stringify({ app: "SENTINEL", version: 1, exportedAt: new Date().toISOString(), records: [...mem.values()].filter((r) => !r.deleted).map(({ collection, id, data, updatedAt }) => ({ collection, id, data, updatedAt, deleted: false })) });
/** Replaces everything on this device. The whole file is checked first, so a bad file changes nothing. */
export async function importAll(text: string): Promise<number> {
  let j: { app?: unknown; version?: unknown; records?: unknown };
  try { j = JSON.parse(text); } catch { throw new Error("That is not a valid SENTINEL backup."); }
  const list = j?.records, now = Date.now();
  if (j?.app !== "SENTINEL" || j.version !== 1 || !Array.isArray(list) || !list.every((r) => r && (COLLECTIONS as readonly string[]).includes(r.collection) && typeof r.id === "string" && r.id && (r.deleted || (r.data && typeof r.data === "object" && !Array.isArray(r.data))))) throw new Error("That is not a valid SENTINEL backup.");
  const recs = list.filter((r) => !r.deleted).map((r): Rec => ({ collection: r.collection, id: r.id, data: r.data, updatedAt: now, deleted: false }));
  await write(recs, true);
  mem.clear(); recs.forEach((r) => mem.set(key(r.collection, r.id), r)); bump();
  return recs.length;
}
/** Removes every trace from this device. */
export async function wipe() {
  mem.clear(); bump();
  idb?.close(); idb = null; ready = null;
  await new Promise<void>((ok) => { const r = indexedDB.deleteDatabase("sentinel"); r.onsuccess = r.onerror = r.onblocked = () => ok(); });
}
export const uid = () => crypto.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2);
