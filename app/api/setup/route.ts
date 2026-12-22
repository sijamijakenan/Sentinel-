import { z } from "zod";
import { db } from "@/lib/server/db";
import { Rec, UPSERT, args } from "@/lib/server/records";
import { clearThrottle, fail, getOwner, hashPassword, json, safeEqual, sameOrigin, startSession, throttled } from "@/lib/server/auth";

const Body = z.object({
  token: z.string().max(200), username: z.string().trim().min(3).max(80),
  password: z.string().min(12).max(200), records: z.array(Rec).max(500).optional(),
});
export async function POST(r: Request) {
  if (!(await sameOrigin())) return fail("Bad origin", 403);
  if (await getOwner()) return fail("Setup is already complete", 409);
  if (await throttled()) return fail("Too many attempts. Wait 15 minutes.", 429);
  const expected = process.env.SETUP_TOKEN;
  if (!expected || expected.length < 16) return fail("Server is missing a SETUP_TOKEN of at least 16 characters", 503);
  const b = Body.safeParse(await r.json().catch(() => null));
  if (!b.success) return fail("Check the form: password needs 12+ characters, and the profile file must be a SENTINEL file", 400);
  if (!safeEqual(b.data.token, expected)) return fail("Setup token does not match", 403);
  const hash = await hashPassword(b.data.password);
  const { tx } = await db();
  const made = await tx(async (q) => {
    const row = await q("INSERT INTO owner (id, username, password_hash) VALUES (1,$1,$2) ON CONFLICT DO NOTHING RETURNING id", [b.data.username.toLowerCase(), hash]);
    if (!row.length) return false;
    for (const rec of b.data.records ?? []) await q(UPSERT, args(rec));
    return true;
  });
  if (!made) return fail("Setup is already complete", 409);
  await clearThrottle();
  await startSession();
  return json({ ok: true });
}
