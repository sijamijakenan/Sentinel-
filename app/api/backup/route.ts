import { z } from "zod";
import { db } from "@/lib/server/db";
import { Rec, args } from "@/lib/server/records";
import { fail, guard, json } from "@/lib/server/auth";
export const GET = guard(async () => {
  const { q } = await db();
  const rows = await q<{ collection: string; id: string; data: unknown; updated_at: string }>("SELECT collection, id, data, updated_at FROM records WHERE NOT deleted ORDER BY collection, id");
  return json({ app: "SENTINEL", version: 1, exportedAt: new Date().toISOString(), records: rows.map((r) => ({ collection: r.collection, id: r.id, data: r.data, updatedAt: Number(r.updated_at), deleted: false })) });
});
const Body = z.object({ app: z.literal("SENTINEL"), version: z.literal(1), records: z.array(Rec).max(50_000) });
/** Restore replaces everything in one transaction: it fully succeeds or changes nothing. */
export const PUT = guard(async (r) => {
  const b = Body.safeParse(await r.json().catch(() => null));
  if (!b.success) return fail("That is not a valid SENTINEL backup", 400);
  const { tx } = await db();
  const now = Date.now();
  await tx(async (q) => {
    await q("SELECT pg_advisory_xact_lock(712)");
    await q("UPDATE records SET deleted = true, data = NULL, updated_at = $1, rev = nextval('record_rev')", [now]);
    for (const rec of b.data.records) {
      await q(`INSERT INTO records (collection, id, data, updated_at, deleted) VALUES ($1,$2,$3::jsonb,$4,$5)
        ON CONFLICT (collection, id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at, deleted = EXCLUDED.deleted, rev = nextval('record_rev')`, args({ ...rec, updatedAt: now + 1 }));
    }
  });
  return json({ ok: true, restored: b.data.records.length });
});
