import { endSession, guard, json } from "@/lib/server/auth";
export const POST = guard(async (r) => { await endSession(new URL(r.url).searchParams.has("all")); return json({ ok: true }); });
