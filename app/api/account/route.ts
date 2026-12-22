import { z } from "zod";
import { db } from "@/lib/server/db";
import { endSession, fail, getOwner, guard, hashPassword, json, startSession, throttled, verifyPassword } from "@/lib/server/auth";
const Change = z.object({ current: z.string().max(200), next: z.string().min(12).max(200) });
export const PATCH = guard(async (r) => {
  if (await throttled()) return fail("Too many attempts. Wait 15 minutes.", 429);
  const b = Change.safeParse(await r.json().catch(() => null));
  if (!b.success) return fail("New password needs 12+ characters", 400);
  const o = await getOwner();
  if (!o || !(await verifyPassword(b.data.current, o.password_hash))) return fail("Current password is wrong", 403);
  await (await db()).q("UPDATE owner SET password_hash = $1 WHERE id = 1", [await hashPassword(b.data.next)]);
  await endSession(true);
  await startSession();
  return json({ ok: true });
});
export const DELETE = guard(async (r) => {
  if (await throttled()) return fail("Too many attempts. Wait 15 minutes.", 429);
  const b = z.object({ password: z.string().max(200), confirm: z.literal("DELETE") }).safeParse(await r.json().catch(() => null));
  if (!b.success) return fail("Type DELETE to confirm", 400);
  const o = await getOwner();
  if (!o || !(await verifyPassword(b.data.password, o.password_hash))) return fail("Password is wrong", 403);
  await endSession(true);
  const { tx } = await db();
  await tx(async (q) => { for (const t of ["records", "login_attempts", "sessions", "owner"]) await q(`DELETE FROM ${t}`); });
  return json({ ok: true });
});
