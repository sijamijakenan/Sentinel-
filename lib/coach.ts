import { EVENTS, show, standards, target, meets, type AgencyId } from "./standards";
import { AGENCIES } from "./content/agencies";
import { CATS, type Question } from "./content/questions";
import type { Answer, Checkin, Srs } from "./types";
import { addDays, clock, diffDays, pretty, weekStart } from "./dates";
import { academic, admin, agencyAge, examDate, gaps, improvement, physical, type World } from "./readiness";
import { BASELINE, best, inRamadan, latest, phaseOn, recoveryState, weekLayout } from "./training";

export interface CatStat { cat: string; n: number; acc: number }
/** Accuracy by category over the last 40 answers each. Needs 5 answers to rank. */
export function catStats(answers: Answer[]): CatStat[] {
  const by = new Map<string, Answer[]>();
  for (const a of [...answers].sort((x, y) => y.at - x.at)) { const l = by.get(a.cat) ?? []; if (l.length < 40) { l.push(a); by.set(a.cat, l); } }
  return [...by].map(([cat, l]) => ({ cat, n: l.length, acc: l.filter((a) => a.ok).length / l.length })).sort((a, b) => a.acc - b.acc || b.n - a.n);
}
export const weakest = (answers: Answer[]) => catStats(answers).filter((c) => c.n >= 5 && c.acc < 0.8);

/** Leitner boxes: a miss returns to box 1, a hit moves up. */
export const BOX_DAYS = [0, 1, 3, 7, 16, 35];
export function nextSrs(prev: Srs | undefined, ok: boolean, today: string, kind: Srs["kind"]): Srs {
  const box = ok ? Math.min(5, (prev?.box ?? 0) + 1) : 1;
  return { kind, box, due: addDays(today, ok ? BOX_DAYS[box] : 1), right: (prev?.right ?? 0) + (ok ? 1 : 0), wrong: (prev?.wrong ?? 0) + (ok ? 0 : 1) };
}
/** Small seeded generator so a day's quiz is stable if the page reloads. */
export function rng(seed: string) { let h = 1779033703; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 3432918353); return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
export function shuffle<T>(a: T[], r: () => number): T[] { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
/** Due reviews first, then weak subjects, then least-seen. Difficulty rises with accuracy. */
export function pick(pool: Question[], n: number, answers: Answer[], srs: Map<string, Srs>, today: string, seed: string): Question[] {
  const r = rng(seed), stats = new Map(catStats(answers).map((c) => [c.cat, c])), seen = new Map<string, number>();
  for (const a of answers) seen.set(a.qid, (seen.get(a.qid) ?? 0) + 1);
  const scored = pool.filter((q) => q.type !== "written").map((q) => {
    const s = srs.get(q.id), c = stats.get(q.cat), want = !c || c.n < 5 ? 1 : c.acc > 0.85 ? 3 : c.acc > 0.65 ? 2 : 1;
    return { q, w: (s && s.due <= today ? 100 + s.wrong * 5 : s ? -20 * s.box : 0) + (c && c.n >= 5 ? (1 - c.acc) * 30 : 10) - (seen.get(q.id) ?? 0) * 4 - Math.abs(q.diff - want) * 6 + r() * 25 };
  }).sort((a, b) => b.w - a.w);
  const out: Question[] = [], per = new Map<string, number>(), cap = Math.max(2, Math.ceil(n / 3));
  const kinds = new Set(pool.map((q) => q.cat)).size;
  for (const { q } of scored) { if (out.length >= n) break; if (kinds > 3 && (per.get(q.cat) ?? 0) >= cap) continue; per.set(q.cat, (per.get(q.cat) ?? 0) + 1); out.push(q); }
  for (const { q } of scored) { if (out.length >= n) break; if (!out.includes(q)) out.push(q); }
  return shuffle(out, r);
}
export interface Advice { id: string; tone: "act" | "good" | "warn"; title: string; body: string; basis: string; go?: string }
/** Every line is built from stored records and states the record it used. */
export function coach(w: World, checkin: Checkin | undefined, srs: (Srs & { id: string })[]): Advice[] {
  const p = w.profile, first = p.name.split(" ")[0], out: Advice[] = [], ex = examDate(p), left = diffDays(w.today, ex);
  const add = (a: Advice) => out.push(a);
  const rec = recoveryState(checkin, w.logs, w.today);
  if (rec.state === "stop") add({ id: "stop", tone: "warn", title: "No training today", body: "Rest is the assignment. If the symptom is severe, worsening, or includes chest pain, fainting or trouble breathing, get medical care now.", basis: rec.why.join(" "), go: "recovery" });
  else if (rec.state === "reduce") add({ id: "reduce", tone: "warn", title: "Today’s session is cut back", body: "Volume is down and the hard work waits. One lighter day costs nothing.", basis: rec.why.join(" "), go: "train" });
  if (!checkin) add({ id: "checkin", tone: "act", title: "Log this morning’s check-in", body: "Without sleep, soreness and energy, the plan cannot adjust to how you feel.", basis: "No check-in stored for today.", go: "recovery" });
  const layout = weekLayout(p, w.today).find((d) => d.date === w.today)!;
  if (layout.kind === "rest" && rec.state === "go") { const due = srs.filter((s) => s.due <= w.today).length; add({ id: "rest", tone: "good", title: "Scheduled recovery day", body: `Do the mobility work${due ? ` and review ${due} due item${due > 1 ? "s" : ""}` : ""}.`, basis: "Your training days setting.", go: due ? "study/review" : "train" }); }
  const run = latest(w.perf, "run15"), gwt = target(standards("gadnr", p.sex, 21)!.find((s) => s.event === "run15")!, p.bufferPct);
  if (run) {
    const d = Math.round(run.value - gwt);
    if (d > 0) add({ id: "run", tone: run.value < 960 ? "act" : "warn", title: `${first}, your 1.5-mile run is ${d >= 60 ? clock(d) + " (min:sec)" : d + " seconds"} above your Game Warden target`, body: `${run.value < 960 ? "You are under DNR’s 16:00 limit but short of your own buffer." : "You are over DNR’s 16:00 limit."} Easy volume and 400s move this fastest.`, basis: `Latest run ${clock(run.value)} on ${pretty(run.date)}; personal target ${clock(gwt)}.`, go: "train" });
    else add({ id: "run", tone: "good", title: "Your 1.5-mile run meets your Game Warden target", body: "Point the hard running at the Marshals and ATF time next.", basis: `Latest run ${clock(run.value)}; personal target ${clock(gwt)}.`, go: "agencies/usms" });
  }
  const untested = BASELINE.flatMap((b) => b.events).filter((e) => !w.perf.some((x) => x.event === e));
  if (untested.length) add({ id: "base", tone: "act", title: `Next assessment: ${EVENTS[untested[0]].name}`, body: "Readiness stays blank until each event has a real number.", basis: `${untested.length} baseline event${untested.length > 1 ? "s" : ""} not logged.`, go: "train/tests" });
  if (!w.perf.some((x) => x.event === "swim25" && x.value >= 1) && left > 0 && left <= 75) add({ id: "swim", tone: "warn", title: "The 25 m clothed swim is unproven", body: p.poolAccess ? "Put a supervised pool session on the calendar this week." : "No pool is on file. Find one with a lifeguard, or a lesson, this month.", basis: `No completed swim logged; ${left} days to target.`, go: "agencies/gadnr" });
  for (const e of ["pushups1", "situps1", "pullups", "run15", "pushupsMax"] as const) {
    const i = improvement(w.perf, e, 42, w.today);
    if (i && Math.abs(i.pct) >= 3) { const wk = Math.max(1, Math.round(diffDays(i.from.date, i.to.date) / 7)); add({ id: "imp" + e, tone: i.pct > 0 ? "good" : "warn", title: `${EVENTS[e].name} ${i.pct > 0 ? "improved" : "slipped"} ${Math.abs(i.pct).toFixed(0)}% over ${wk} week${wk > 1 ? "s" : ""}`, body: i.pct > 0 ? "Keep the current dose. It is working." : "Check sleep and recent load before adding work.", basis: `${show(e, i.from.value)} on ${pretty(i.from.date)} to ${show(e, i.to.value)} on ${pretty(i.to.date)}.`, go: "analytics" }); }
  }
  const g = gaps(w)[0];
  if (g) add({ id: "gap", tone: "act", title: `Biggest gap: ${EVENTS[g.event].name} for ${AGENCIES.find((a) => a.id === g.agency)!.short}`, body: EVENTS[g.event].unit === "pass" ? "Completing it once removes the gap." : `You need ${show(g.event, g.min)}. Your best is ${show(g.event, g.value)}.`, basis: "Largest percentage shortfall across all logged official events.", go: "agencies/" + g.agency });
  const weak = weakest(w.answers)[0];
  if (weak) add({ id: "weak", tone: "act", title: `Weakest study category: ${CATS[weak.cat].name}`, body: "Take a focused 10-question set today, then reread the lesson.", basis: `${Math.round(weak.acc * 100)}% on your last ${weak.n} answers.`, go: "study/weak" });
  const wk = weekStart(w.today), planned = weekLayout(p, w.today).filter((d) => d.kind !== "rest" && d.date < w.today).length, did = new Set(w.logs.filter((l) => l.day >= wk && l.day < w.today).map((l) => l.day)).size;
  if (p.programStart && p.programStart <= wk && planned - did >= 2) add({ id: "missed", tone: "warn", title: `${planned - did} sessions missed this week`, body: "Do today’s session as written. Do not add the missed ones. If mornings are failing, move the time.", basis: `${did} of ${planned} planned sessions logged since Monday.`, go: "train" });
  if (inRamadan(p, w.today)) add({ id: "ram", tone: "good", title: "Ramadan mode is on", body: "Volume is reduced and hard efforts sit next to a meal. Moving a session around prayer or iftar never counts against you.", basis: `Your Ramadan dates: ${pretty(p.ramadanStart)} to ${pretty(p.ramadanEnd)}.`, go: "settings" });
  else if (p.ramadanOn && ex >= p.ramadanStart && ex <= p.ramadanEnd && left > 0) add({ id: "ramx", tone: "warn", title: "Your target date falls in Ramadan", body: "Build the fitness before it starts, then hold it. Ask your recruiter about test dates early, and plan sleep, suhoor and hydration for test day.", basis: `Target ${pretty(ex)}; Ramadan ${pretty(p.ramadanStart)} to ${pretty(p.ramadanEnd)} (expected, moon sighting may shift it).`, go: "settings" });
  if (p.programStart && phaseOn(w.today, p.programStart, ex) === 5) add({ id: "taper", tone: "good", title: "Taper week", body: "Fitness is banked. Sleep and light speed work only.", basis: `${left} days to target.`, go: "train" });
  for (const a of AGENCIES) { const st = w.agencies[a.id]; if (st?.followUp && st.followUp <= w.today) add({ id: "fu" + a.id, tone: "act", title: `Follow up with ${a.short}`, body: "Make the call or send the note yourself, then log the result.", basis: `Follow-up date ${pretty(st.followUp)}.`, go: "agencies/" + a.id }); }
  if (!w.agencies.gadnr?.checks?.postexam) add({ id: "post", tone: "warn", title: "Confirm your POST Entrance Exam score", body: "DNR requires it with the application unless you are already certified. One phone call settles it.", basis: "The item is unchecked on your Game Warden list.", go: "agencies/gadnr" });
  return out;
}
/** Agency closest to meeting its official physical minimums. */
export function closest(w: World): { id: AgencyId; name: string; why: string } | null {
  const c = AGENCIES.map((a) => ({ a, s: physical(w, a.id) })).filter((x) => x.s.value !== null).sort((x, y) => y.s.value! - x.s.value!)[0];
  return c ? { id: c.a.id, name: c.a.name, why: c.s.label } : null;
}
export function mostImproved(w: World) { return (Object.keys(EVENTS) as (keyof typeof EVENTS)[]).map((e) => ({ e, i: improvement(w.perf, e) })).filter((x) => x.i && x.i.pct > 0).sort((a, b) => b.i!.pct - a.i!.pct)[0] ?? null; }
export function nextAction(w: World, id: AgencyId): string {
  const a = AGENCIES.find((x) => x.id === id)!, st = w.agencies[id];
  const stage = a.stages.find((s) => st?.stages?.[s.id]?.state === "active");
  const check = a.checks.find((c) => !st?.checks?.[c.id]);
  if (id === "gadnr" && !st?.checks?.postexam) return "Confirm POST Entrance Exam score is on file";
  if (st?.followUp) return `Follow up ${pretty(st.followUp, { month: "short", day: "numeric" })}`;
  const e = standards(id, w.profile.sex, agencyAge(w.profile, id, st).age)?.find((s) => !best(w.perf, s.event));
  if (e) return `Test baseline: ${EVENTS[e.event].name}`;
  const miss = standards(id, w.profile.sex, agencyAge(w.profile, id, st).age)?.find((s) => { const b = best(w.perf, s.event); return b && !meets(s, b.value); });
  if (miss) return `Close the gap: ${EVENTS[miss.event].name}`;
  if (check) return `Check off: ${check.label}`;
  if (academic(w, id).value === null) return "Answer 20 study questions";
  if (admin(w, id).value !== 100) return "Finish document checklist";
  return stage ? `Prepare for: ${stage.label}` : "Hold readiness";
}
