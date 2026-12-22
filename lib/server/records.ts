import "server-only";
import { z } from "zod";
import { COLLECTIONS } from "../collections";

export const Rec = z.object({
  collection: z.enum(COLLECTIONS),
  id: z.string().min(1).max(120),
  data: z.record(z.string(), z.unknown()).nullable(),
  updatedAt: z.number().int().positive(),
  deleted: z.boolean(),
}).refine((r) => JSON.stringify(r.data ?? null).length < 200_000, "Record too large");
export type RecT = z.infer<typeof Rec>;

/** Last write wins; the WHERE clause makes replays and stale edits no-ops. */
export const UPSERT = `INSERT INTO records (collection, id, data, updated_at, deleted) VALUES ($1,$2,$3::jsonb,$4,$5)
ON CONFLICT (collection, id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at, deleted = EXCLUDED.deleted, rev = nextval('record_rev')
WHERE records.updated_at < EXCLUDED.updated_at`;
/** Clamp far-future clocks so a wrong device date cannot lock a record. */
export const args = (r: RecT) => [r.collection, r.id, r.deleted ? null : JSON.stringify(r.data), Math.min(r.updatedAt, Date.now() + 60_000), r.deleted];
