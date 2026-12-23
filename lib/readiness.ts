import type { AgencyId, EventId } from "./standards";
import { EVENTS, FBI_EVENTS, NO_PUBLISHED_TEST, fbiScore, meets, standards } from "./standards";
import type { AgencyState, Answer, LessonState, Orders, Perf, Practice, Profile, Story, WorkoutLog } from "./types";
import { addDays, ageOn, dow } from "./dates";
import { best } from "./training";
import { AGENCIES } from "./content/agencies";

export interface Score { value: number | null; label: string; how: string }
export interface World {
  profile: Profile; perf: Perf[]; logs: WorkoutLog[]; answers: Answer[]; lessons: (LessonState & { id: string })[]; stories: Story[]; practice: Practice[];
  orders: (Orders & { id: string })[]; agencies: Record<string, AgencyState | undefined>; today: string;
  lessonIndex: { id: string; subject: string }[]; subjectOf: (cat: string) => string;
}
export const examDate = (p: Profile) => p.confirmedExam || p.trainingTarget;
export function agencyAge(p: Profile, id: AgencyId, st?: AgencyState): { age: number; on: string } {
  const on = id === "gadnr" ? examDate(p) : st?.stages?.fitness?.date || examDate(p);
  return { age: ageOn(p.dob, on), on };
}
/** 100 at the official minimum. Below it, each 1% short costs 2 points. */
export function eventScore(e: EventId, min: number, v: number, ok: boolean): number {
  if (ok) return 100;
  if (EVENTS[e].unit === "pass") return 0;
  const short = EVENTS[e].better === "low" ? (v - min) / min : (min - v) / min;
  return Math.max(0, Math.min(99, Math.round(100 - short * 200)));
}
export function physical(w: World, id: AgencyId): Score & { tested: number; total: number; passing: number } {
  const { age } = agencyAge(w.profile, id, w.agencies[id]);
  const s = standards(id, w.profile.sex, age);
  if (NO_PUBLISHED_TEST.includes(id)) return { value: null, label: "No published standard", how: "No entry fitness standard is published for this track, so no percentage is shown.", tested: 0, total: 0, passing: 0 };
  if (!s) return { value: null, label: "No published bracket for this age", how: "The agency publishes no minimum for the age on test day.", tested: 0, total: 0, passing: 0 };
  const got = s.map((x) => { const b = best(w.perf, x.event); return b ? { x, ok: meets(x, b.value), sc: eventScore(x.event, x.min, b.value, meets(x, b.value)) } : null; });
  const done = got.filter((g) => g !== null), passing = done.filter((g) => g.ok).length;
  const base = { tested: done.length, total: s.length, passing };
  if (!done.length) return { ...base, value: null, label: "Baseline required", how: `Log all ${s.length} events to unlock this.` };
  if (done.length < s.length) return { ...base, value: null, label: `${done.length} of ${s.length} events tested`, how: "No percentage until every official event has a logged result." };
  let value = Math.round(done.reduce((a, g) => a + g.sc, 0) / done.length), label = `${passing} of ${s.length} at minimum`;
  if (id === "fbi") {
    const r = fbiScore(w.profile.sex, Object.fromEntries(FBI_EVENTS.map((e) => [e, best(w.perf, e)!.value])));
    label = `${r.total} of 10 points needed`;
    if (!r.pass) value = Math.min(value, 99, Math.max(0, Math.round((r.total / 10) * 100)));
  }
  return { ...base, value, label, how: "Average across official events using your best logged result. Meeting the minimum scores 100; every 1% short costs 2 points. FBI is also capped by total points out of 10." };
}
export function academic(w: World, id?: AgencyId): Score {
  const subj = id ? AGENCIES.find((a) => a.id === id)!.subjects : AGENCIES[0].subjects;
  const ans = w.answers.filter((a) => subj.includes(w.subjectOf(a.cat))).sort((a, b) => b.at - a.at).slice(0, 100);
  const need = w.lessonIndex.filter((l) => subj.includes(l.subject)), done = need.filter((l) => w.lessons.find((x) => x.id === l.id)?.done).length;
  const how = "Half lesson completion for this agency’s subjects, half accuracy over your last 100 graded answers in them. Needs 20 answers.";
  if (ans.length < 20) return { value: null, label: ans.length ? `${ans.length} of 20 answers` : "Baseline required", how };
  const acc = ans.filter((a) => a.ok).length / ans.length;
  return { value: Math.round(50 * (done / Math.max(1, need.length)) + 50 * acc), label: `${Math.round(acc * 100)}% accuracy, ${done}/${need.length} lessons`, how };
}
export function interviewScore(w: World, id?: AgencyId): Score {
  const how = "Half from up to 8 completed STAR stories, half from up to 12 practiced answers weighted by your own rubric score.";
  const st = w.stories.filter((s) => s.s?.trim() && s.t?.trim() && s.a?.trim() && s.r?.trim()).length;
  const pr = w.practice.filter((p) => !id || p.agency === id || p.agency === "all");
  if (!st && !pr.length) return { value: null, label: "Not started", how };
  const q = pr.slice(-12).reduce((a, p) => { const v = Object.values(p.rubric); return a + (v.length ? v.reduce((x, y) => x + y, 0) / v.length / 5 : 0); }, 0) / 12;
  return { value: Math.round(50 * Math.min(1, st / 8) + 50 * q), label: `${st} ${st === 1 ? "story" : "stories"}, ${pr.length} practiced`, how };
}
export function admin(w: World, id: AgencyId): Score {
  const a = AGENCIES.find((x) => x.id === id)!, s = w.agencies[id];
  const total = a.checks.length + a.docs.length, n = a.checks.filter((c) => s?.checks?.[c.id]).length + a.docs.filter((c) => s?.docs?.[c.id]).length;
  return { value: Math.round((n / total) * 100), label: `${n} of ${total} items`, how: "Eligibility and document items you have checked off." };
}
export const ORDER_KINDS = ["workout", "study", "quiz", "app"];
/** A day counts when 60% of its orders are done. Exempt days are neutral. */
export function dayPct(o: Orders | undefined, ids: string[]): number { return ids.length ? Math.round((ids.filter((i) => o?.done?.[i]).length / ids.length) * 100) : 0; }
export function dayTasks(p: Profile, o: Orders | undefined, d: string): string[] {
  return [...p.schedule.filter((b) => !b.days || b.days.includes(dow(d))).filter((b) => o?.moved?.[b.id] === undefined).map((b) => b.id), ...(o?.added ?? []).map((a) => a.id)];
}
export type DayState = "done" | "exempt" | "missed" | "open" | "none";
export function dayState(w: Pick<World, "profile" | "orders" | "today">, d: string): DayState {
  const o = w.orders.find((x) => x.id === d);
  if (o?.exempt) return "exempt";
  if (!w.profile.programStart || d < w.profile.programStart || d > w.today) return "none";
  if (dayPct(o, dayTasks(w.profile, o, d)) >= 60) return "done";
  return d === w.today ? "open" : "missed";
}
export function streaks(w: Pick<World, "profile" | "orders" | "today">): { current: number; longest: number } {
  let run = 0, longest = 0;
  if (!w.profile.programStart) return { current: 0, longest: 0 };
  for (let d = w.profile.programStart; d <= w.today; d = addDays(d, 1)) {
    const s = dayState(w, d);
    if (s === "done") { run++; longest = Math.max(longest, run); } else if (s === "missed") run = 0;
  }
  return { current: run, longest };
}
export function consistency(w: World, days = 28): Score {
  const how = `Completed days divided by required days over the last ${days}. A day counts at 60% of orders. Rest, illness, religious and family exemptions are left out entirely.`;
  let done = 0, req = 0;
  for (let i = 0; i < days; i++) { const s = dayState(w, addDays(w.today, -i)); if (s === "done") { done++; req++; } else if (s === "missed") req++; }
  return req < 3 ? { value: null, label: "Needs 3 days of orders", how } : { value: Math.round((done / req) * 100), label: `${done} of ${req} days`, how };
}
export interface Gap { event: EventId; agency: AgencyId; min: number; value: number; short: number }
export function gaps(w: World): Gap[] {
  return AGENCIES.flatMap((a) => (standards(a.id, w.profile.sex, agencyAge(w.profile, a.id, w.agencies[a.id]).age) ?? []).flatMap((s) => {
    const b = best(w.perf, s.event);
    if (!b || meets(s, b.value)) return [];
    const short = EVENTS[s.event].unit === "pass" ? 1 : EVENTS[s.event].better === "low" ? (b.value - s.min) / s.min : (s.min - b.value) / s.min;
    return [{ event: s.event, agency: a.id, min: s.min, value: b.value, short }];
  })).sort((a, b) => b.short - a.short);
}
export function improvement(perf: Perf[], e: EventId, days?: number, today?: string): { pct: number; from: Perf; to: Perf } | null {
  const h = perf.filter((p) => p.event === e && (!days || !today || p.date >= addDays(today, -days))).sort((a, b) => (a.date < b.date ? -1 : 1));
  if (h.length < 2 || EVENTS[e].unit === "pass" || !h[0].value) return null;
  const from = h[0], to = h[h.length - 1];
  if (from.date === to.date) return null;
  return { from, to, pct: ((EVENTS[e].better === "low" ? from.value - to.value : to.value - from.value) / from.value) * 100 };
}
