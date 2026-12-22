/** Calendar math on YYYY-MM-DD strings, always in the owner's time zone. */
export const TZ = "America/New_York";
const fmt = new Map<string, Intl.DateTimeFormat>();
export function dayOf(ms: number = Date.now(), tz = TZ): string {
  let f = fmt.get(tz);
  if (!f) fmt.set(tz, (f = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" })));
  return f.format(ms);
}
const utc = (d: string) => Date.parse(d + "T00:00:00Z");
export const addDays = (d: string, n: number) => new Date(utc(d) + n * 864e5).toISOString().slice(0, 10);
/** Whole days from a to b. Immune to daylight saving changes. */
export const diffDays = (a: string, b: string) => Math.round((utc(b) - utc(a)) / 864e5);
export const dow = (d: string) => new Date(utc(d)).getUTCDay();
export const weekStart = (d: string) => addDays(d, -((dow(d) + 6) % 7)); // Monday
export const isDate = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(utc(s)) && new Date(utc(s)).toISOString().slice(0, 10) === s;
export function ageOn(dob: string, on: string): number {
  const [y, m, d] = dob.split("-").map(Number), [Y, M, D] = on.split("-").map(Number);
  return Y - y - (M < m || (M === m && D < d) ? 1 : 0);
}
export const pretty = (d: string, o: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" }) =>
  new Intl.DateTimeFormat("en-US", { ...o, timeZone: "UTC" }).format(utc(d));
export const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** "12:51", "2:06.4", "52.4" -> seconds. null when it is not a time. */
export function parseTime(s: string): number | null {
  const m = s.trim().replace(/\s*s(ec)?$/i, "").match(/^(?:(\d{1,3}):)?(\d{1,3})(\.\d{1,2})?$/);
  if (!m) return null;
  const sec = Number(m[2] + (m[3] ?? ""));
  if (m[1] !== undefined && Number(m[2]) >= 60) return null;
  return (m[1] ? Number(m[1]) * 60 : 0) + sec;
}
export function clock(sec: number, tenths = false): string {
  const t = tenths ? Math.round(sec * 10) / 10 : Math.round(sec);
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${tenths ? s.toFixed(1).padStart(4, "0") : String(s).padStart(2, "0")}`;
}
