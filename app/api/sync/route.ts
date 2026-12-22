import { z } from "zod";
import { db } from "@/lib/server/db";
import { Rec, UPSERT, args } from "@/lib/server/records";
import { fail, guard, json } from "@/lib/server/auth";
const Body = z.object({ since: z.number().int().min(0), changes: z.array(Rec).max(500) });
export const POST = guard(async (r) => {
  const b = Body.safeParse(await r.json().catch(() => null));
  if (!b.success) return fail("Invalid sync payload", 400);
  const { tx } = await db();
  const rows = await tx(async (q) => {
    // Serialize writers so a reader can never skip a rev that commits late.
    await q("SELECT pg_advisory_xact_lock(712)");
    for (const c of b.data.changes) await q(UPSERT, args(c));
    return q<{ collection: string; id: string; data: unknown; updated_at: string; deleted: boolean; rev: string }>(
      "SELECT collection, id, data, updated_at, deleted, rev FROM records WHERE rev > $1 ORDER BY rev LIMIT 1000", [b.data.since]);
  });
  return json({
    records: rows.map((x) => ({ collection: x.collection, id: x.id, data: x.data, updatedAt: Number(x.updated_at), deleted: x.deleted })),
    rev: rows.length ? Number(rows[rows.length - 1].rev) : b.data.since, more: rows.length === 1000,
  });
});
