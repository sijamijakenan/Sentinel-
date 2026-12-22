import { z } from "zod";
import { clearThrottle, fail, getOwner, hashPassword, json, safeEqual, sameOrigin, startSession, throttled, verifyPassword } from "@/lib/server/auth";
const Body = z.object({ username: z.string().max(80), password: z.string().max(200) });
export async function POST(r: Request) {
  if (!(await sameOrigin())) return fail("Bad origin", 403);
  if (await throttled()) return fail("Too many attempts. Wait 15 minutes.", 429);
  const b = Body.safeParse(await r.json().catch(() => null));
  if (!b.success) return fail("Enter your username and password", 400);
  const o = await getOwner();
  // Always run the KDF so timing does not reveal whether the username exists.
  const good = o ? await verifyPassword(b.data.password, o.password_hash) : (await hashPassword(b.data.password), false);
  if (!o || !good || !safeEqual(b.data.username.trim().toLowerCase(), o.username)) return fail("Username or password is wrong", 401);
  await clearThrottle();
  await startSession();
  return json({ ok: true });
}
