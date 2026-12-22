import "server-only";
import { cookies, headers } from "next/headers";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { db } from "./db";

export const COOKIE = "sentinel_session";
const DAYS = 30;
const N = 2 ** 15;

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const kdf = (pw: string, salt: Buffer) =>
  new Promise<Buffer>((ok, no) => scrypt(pw, salt, 64, { N, r: 8, p: 1, maxmem: 128 * N * 8 * 2 }, (e, k) => (e ? no(e) : ok(k))));

export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await kdf(pw, salt)).toString("hex")}`;
}
export async function verifyPassword(pw: string, stored: string) {
  const [s, h] = stored.split(":");
  return timingSafeEqual(await kdf(pw, Buffer.from(s, "hex")), Buffer.from(h, "hex"));
}
export const safeEqual = (a: string, b: string) => timingSafeEqual(Buffer.from(sha(a)), Buffer.from(sha(b)));

export async function startSession() {
  const token = randomBytes(32).toString("base64url");
  const { q } = await db();
  await q("DELETE FROM sessions WHERE expires_at < now()");
  await q("INSERT INTO sessions (token_hash, expires_at) VALUES ($1, now() + ($2 || ' days')::interval)", [sha(token), String(DAYS)]);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "strict", path: "/", maxAge: DAYS * 86400,
    secure: process.env.NODE_ENV === "production" && process.env.ALLOW_HTTP !== "1",
  });
}
export async function authed() {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return false;
  const { q } = await db();
  return (await q("SELECT 1 FROM sessions WHERE token_hash = $1 AND expires_at > now()", [sha(t)])).length === 1;
}
export async function endSession(all = false) {
  const jar = await cookies();
  const t = jar.get(COOKIE)?.value;
  const { q } = await db();
  if (all) await q("DELETE FROM sessions"); else if (t) await q("DELETE FROM sessions WHERE token_hash = $1", [sha(t)]);
  jar.delete(COOKIE);
}
export async function getOwner() {
  const { q } = await db();
  return (await q<{ username: string; password_hash: string }>("SELECT username, password_hash FROM owner WHERE id = 1"))[0] ?? null;
}

/** 8 attempts per 15 minutes per client, and 40 overall. */
export async function throttled() {
  const h = await headers();
  const who = sha("sentinel:" + (h.get("x-forwarded-for")?.split(",")[0].trim() || "local"));
  const { q } = await db();
  await q("DELETE FROM login_attempts WHERE at < now() - interval '15 minutes'");
  const [r] = await q<{ mine: number; total: number }>("SELECT count(*) FILTER (WHERE who = $1)::int AS mine, count(*)::int AS total FROM login_attempts", [who]);
  if (r.mine >= 8 || r.total >= 40) return true;
  await q("INSERT INTO login_attempts (who) VALUES ($1)", [who]);
  return false;
}
export async function clearThrottle() { await (await db()).q("DELETE FROM login_attempts"); }

/** Second CSRF barrier behind SameSite=Strict: the Origin must match the host. */
export async function sameOrigin() {
  const h = await headers();
  const o = h.get("origin");
  if (!o) return false;
  try { return new URL(o).host === (h.get("x-forwarded-host") || h.get("host")); } catch { return false; }
}
export const json = (b: unknown, status = 200) => Response.json(b, { status, headers: { "Cache-Control": "no-store" } });
export const fail = (error: string, status: number) => json({ error }, status);

/** Wraps a private handler: origin check on writes, session check always, no detail in logs. */
export function guard(fn: (r: Request) => Promise<Response>) {
  return async (r: Request) => {
    try {
      if (r.method !== "GET" && !(await sameOrigin())) return fail("Bad origin", 403);
      if (!(await authed())) return fail("Sign in required", 401);
      return await fn(r);
    } catch (e) {
      console.error("api error", e instanceof Error ? e.name : "unknown");
      return fail("Server error", 500);
    }
  };
}
