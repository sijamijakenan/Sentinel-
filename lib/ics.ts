import type { Evt } from "./types";
import { addDays } from "./dates";
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
/** RFC 5545 calendar with a one-day alarm. Times use America/New_York. */
export function ics(list: (Evt & { id: string })[], now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, "");
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//SENTINEL//Private//EN", "CALSCALE:GREGORIAN",
    "BEGIN:VTIMEZONE", "TZID:America/New_York", "BEGIN:DAYLIGHT", "DTSTART:20070311T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU", "TZOFFSETFROM:-0500", "TZOFFSETTO:-0400", "TZNAME:EDT", "END:DAYLIGHT", "BEGIN:STANDARD", "DTSTART:20071104T020000", "RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU", "TZOFFSETFROM:-0400", "TZOFFSETTO:-0500", "TZNAME:EST", "END:STANDARD", "END:VTIMEZONE"];
  for (const e of list) {
    const d = e.date.replace(/-/g, "");
    L.push("BEGIN:VEVENT", `UID:${e.id}@sentinel.local`, `DTSTAMP:${stamp}`);
    if (e.time) L.push(`DTSTART;TZID=America/New_York:${d}T${e.time.replace(":", "")}00`, "DURATION:PT1H"); else L.push(`DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${addDays(e.date, 1).replace(/-/g, "")}`);
    L.push(`SUMMARY:${esc(e.title)}`, "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:-P1D", `DESCRIPTION:${esc(e.title)}`, "END:VALARM", "END:VEVENT");
  }
  L.push("END:VCALENDAR");
  return L.map((l) => { let o = l, r = ""; while (o.length > 73) { r += o.slice(0, 73) + "\r\n "; o = o.slice(73); } return r + o; }).join("\r\n") + "\r\n";
}
