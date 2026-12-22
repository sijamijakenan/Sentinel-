import { authed, getOwner, json, fail } from "@/lib/server/auth";
export async function GET() {
  try { return json({ needsSetup: !(await getOwner()), signedIn: await authed() }); }
  catch { return fail("Database unavailable", 503); }
}
