"use client";
import { useState } from "react";
import { all } from "@/lib/store";
import { Bars, Details, PageHead, Panel, Ring, Seg, Trend } from "./ui";
import { useWorld } from "./world";
import { addDays, clock, pretty, weekStart } from "@/lib/dates";
import { EVENTS, show, type EventId } from "@/lib/standards";
import { academic, consistency, gaps, interviewScore, physical, admin } from "@/lib/readiness";
import { catStats, closest, mostImproved, nextAction } from "@/lib/coach";
import { BASELINE } from "@/lib/training";
import { AGENCIES } from "@/lib/content/agencies";
import { CATS } from "@/lib/content/questions";
import type { Quiz } from "@/lib/types";

export function Analytics() {
  const w = useWorld(), [span, setSpan] = useState<"30" | "90" | "all">("all"), [ag, setAg] = useState<"gadnr" | "usms" | "atf" | "fbi">("gadnr"), from = span === "all" ? "0" : addDays(w.today, -Number(span));
  const ph = physical(w, ag), S = [["Physical", ph], ["Academic", academic(w, ag)], ["Interview", interviewScore(w, ag)], ["Administrative", admin(w, ag)], ["Consistency", consistency(w)]] as const;
  const g = gaps(w)[0], imp = mostImproved(w), cl = closest(w), nxt = BASELINE.flatMap((b) => b.events).find((e) => !w.perf.some((p) => p.event === e)), a = AGENCIES.find((x) => x.id === ag)!, st = w.agencies[ag], open = a.checks.filter((c) => !st?.checks?.[c.id]);
  const oldest = !nxt && w.perf.length ? [...new Set(w.perf.map((p) => p.event))].map((e) => ({ e, d: w.perf.filter((p) => p.event === e).map((p) => p.date).sort().pop()! })).sort((x, y) => (x.d < y.d ? -1 : 1))[0] : null;
  const wk = weekStart(w.today), weeks = Array.from({ length: 8 }, (_, i) => addDays(wk, -7 * (7 - i))), W = (f: (s: string, e: string) => number) => weeks.map((s) => ({ k: pretty(s, { month: "numeric", day: "numeric" }), v: Math.round(f(s, addDays(s, 6)) * 10) / 10 }));
  const cats = catStats(w.answers).filter((c) => c.n >= 5), exams = all<Quiz>("quiz").filter((q) => q.finishedAt && q.graded).sort((x, y) => x.finishedAt! - y.finishedAt!);
  const evs = (Object.keys(EVENTS) as EventId[]).filter((e) => EVENTS[e].unit !== "pass" && w.perf.some((p) => p.event === e && p.date >= from));
  return <><PageHead back="more" title="Performance intelligence" sub="Personal indicators only. They are separate from official pass or fail rules and never predict selection." />
    <div className="mb-4"><Seg label="Agency" value={ag} onChange={setAg} options={AGENCIES.map((x) => [x.id, x.short])} /></div>
    <Panel n="01" title={`Readiness: ${a.name}`}><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{S.map(([k, s]) => <Ring key={k} label={k} value={s.value} sub={s.label} />)}</div><Details title="How each number is calculated">{S.map(([k, s]) => <p key={k} className="mb-2"><b>{k}.</b> {s.how}</p>)}</Details></Panel>
    <Panel n="02" title="Assessment" className="mt-4"><table className="t"><tbody>{([["Biggest weakness", g ? `${EVENTS[g.event].name} (${AGENCIES.find((x) => x.id === g.agency)!.short}): ${show(g.event, g.value)}${EVENTS[g.event].unit === "pass" ? "" : `, needs ${show(g.event, g.min)}`}` : w.perf.length ? "No logged event is below a minimum" : "Baseline required"], ["Most improved", imp ? `${EVENTS[imp.e].name}, ${imp.i!.pct.toFixed(1)}% since ${pretty(imp.i!.from.date)}` : "Needs two dated results in one event"], ["Closest to physical qualification", cl ? `${cl.name}: ${cl.why}` : "Needs every event for at least one agency"], ["Next priority", nextAction(w, ag)], ["Next assessment", nxt ? EVENTS[nxt].name : oldest ? `Retest ${EVENTS[oldest.e].name}, last done ${pretty(oldest.d)}` : "–"], ["Uncompleted requirements", open.length ? `${open.length}: ${open.map((c) => c.label).join("; ")}` : "None on the checklist"]] as const).map(([k, v]) => <tr key={k}><th scope="row" className="w-[34%] !border-line">{k}</th><td>{v}</td></tr>)}</tbody></table></Panel>
    <div className="mb-3 mt-6 flex flex-wrap items-center justify-between gap-3"><h2 className="text-[25px]">Event history</h2><Seg label="Range" value={span} onChange={setSpan} options={[["30", "30 days"], ["90", "90 days"], ["all", "All"]]} /></div>
    {evs.length ? <div className="grid gap-4 lg:grid-cols-2">{evs.map((e) => <Panel key={e} title={EVENTS[e].name}><Trend label={EVENTS[e].unit === "time" ? "Time" : "Reps"} invert={EVENTS[e].better === "low"} fmt={EVENTS[e].unit === "time" ? (n) => clock(n, EVENTS[e].tenths) : String} points={w.perf.filter((p) => p.event === e && p.date >= from).sort((x, y) => (x.date < y.date ? -1 : 1)).map((p) => ({ d: p.date, v: p.value }))} /></Panel>)}</div> : <Panel><p className="muted">Baseline required. Log a test to start a trend.</p><a className="btn sm mt-3" href="#/train/tests">Assessments</a></Panel>}
    <h2 className="mb-3 mt-6 text-[25px]">Weekly work</h2><div className="grid gap-4 lg:grid-cols-3"><Panel title="Running miles"><Bars label="Per week" data={W((s, e) => w.logs.filter((l) => l.day >= s && l.day <= e).reduce((n, l) => n + (l.miles ?? 0), 0))} /></Panel><Panel title="Bike minutes"><Bars label="Per week" data={W((s, e) => w.logs.filter((l) => l.day >= s && l.day <= e).reduce((n, l) => n + (l.bikeMin ?? 0), 0))} /></Panel><Panel title="Study hours"><Bars label="Per week" data={W((s, e) => w.study.filter((l) => l.day >= s && l.day <= e).reduce((n, l) => n + l.min, 0) / 60)} /></Panel></div>
    <div className="mt-4 grid gap-4 lg:grid-cols-2"><Panel title="Quiz accuracy by subject">{cats.length ? cats.map((c) => <div key={c.cat} className="row !min-h-11"><span className="flex-1">{CATS[c.cat].name}</span><span className="num">{Math.round(c.acc * 100)}%</span><span className="num small muted w-10 text-right">{c.n}</span></div>) : <p className="muted">Shows after 5 answers in a subject.</p>}</Panel><Panel title="Quiz and exam scores">{exams.length ? <Trend label="Percent correct" fmt={(n) => Math.round(n) + "%"} points={exams.map((q) => ({ d: q.day, v: (q.score! / q.graded!) * 100 }))} /> : <p className="muted">No finished quizzes yet.</p>}</Panel></div></>;
}
