"use client";
import { useState } from "react";
import { Bars, Details, Field, PageHead, Panel, Pick, Seg } from "./ui";
import { go, useWorld, type Full } from "./world";
import { addDays, clock, dow, isDate, parseTime, pretty, weekStart, DAYS } from "@/lib/dates";
import { BASELINE, PHASES, buildWorkout, earnedLevel, phaseOn, phasePlan, weekLayout } from "@/lib/training";
import { EVENTS, show, type EventId } from "@/lib/standards";
import { examDate } from "@/lib/readiness";
import { AGENCIES } from "@/lib/content/agencies";
import { all, del, get, put, uid } from "@/lib/store";
import type { ActiveWorkout, Item, Override, Perf, Workout, WorkoutMode } from "@/lib/types";

export const itemLine = (i: Item) => `${i.sets > 1 ? i.sets + " x " : ""}${i.kind === "reps" ? `${i.reps} reps` : i.kind === "distance" ? `${i.meters} m` : i.kind === "test" ? "one timed attempt" : clock(i.sec ?? 0)}${i.restSec && i.sets > 1 ? `, rest ${clock(i.restSec)}` : ""}`;
const MODES: [WorkoutMode, string][] = [["planned", "As planned"], ["weather", "Bad weather"], ["short", "Only 20 min"], ["nogym", "No equipment"], ["travel", "Traveling"], ["family", "Family needs me"], ["fatigue", "Very tired"], ["sore", "Sore"], ["rest", "Rest today"]];
export function startWorkout(w: Workout) { put<ActiveWorkout>("active", "current", { plan: w, step: 0, sets: {}, startedAt: Date.now(), activeMs: 0, runningSince: Date.now() }); go("live"); }
export function WorkoutCard({ x }: { x: Workout }) {
  return (
    <>
      <p>{x.purpose}</p>
      <div className="mt-3 flex flex-wrap gap-2"><span className="tag num">{x.minutes} min</span><span className="tag">Difficulty {x.difficulty}/5</span><span className="tag">{x.agencies.includes("all") ? "All agencies" : x.agencies.map((a) => AGENCIES.find((y) => y.id === a)!.short).join(", ")}</span><span className="tag">Phase {x.phase}</span></div>
      {x.adjusted && x.adjusted !== "stop" && <p className="amber mt-3">{x.adjusted}</p>}
      {x.notes.map((n) => <p key={n} className="small mt-2 border-l-2 border-amber pl-3 text-ash">{n}</p>)}
      <div className="mt-4">
        {!!x.warmup.length && <Details title={`Warm-up, ${x.warmup.length} steps`}><ul className="list-disc space-y-1 pl-5 text-ash">{x.warmup.map((s) => <li key={s}>{s}</li>)}</ul></Details>}
        {x.items.map((i) => <Details key={i.name} title={<><span className="block">{i.name}</span><span className="num block text-[14px] font-normal text-amber">{itemLine(i)}</span></>}>{i.pace && <p><span className="text-ash">Target:</span> {i.pace}</p>}<p className="mt-1">{i.how}</p><p className="small muted mt-1">Substitute: {i.sub}</p></Details>)}
        {!!x.cooldown.length && <Details title={`Cooldown, ${x.cooldown.length} steps`}><ul className="list-disc space-y-1 pl-5 text-ash">{x.cooldown.map((s) => <li key={s}>{s}</li>)}</ul></Details>}
      </div>
    </>
  );
}
export function Train({ arg }: { arg: string[] }) {
  const w = useWorld();
  if (arg[0] === "tests") return <Tests w={w} />;
  if (arg[0] === "history") return <History w={w} />;
  if (arg[0] === "plan") return <Plan w={w} />;
  return <Today w={w} day={isDate(arg[0]) ? arg[0] : w.today} />;
}
function Today({ w, day }: { w: Full; day: string }) {
  const x = buildWorkout(day, w.inputs(day)), ov = get<Override>("override", day), log = w.logs.find((l) => l.day === day), active = all<ActiveWorkout>("active")[0], wk = weekStart(day);
  return (
    <>
      <PageHead title="Train" sub={`Phase ${x.phase}: ${PHASES[x.phase]}. Working level ${earnedLevel(w.profile, w.logs, w.today)} of 12, earned by completed weeks.`} />
      <div className="mb-4 flex flex-wrap gap-2"><a className="btn sm" href="#/train/tests">Assessments</a><a className="btn sm" href="#/train/plan">Program</a><a className="btn sm" href="#/train/history">History</a></div>
      <div className="mb-4 grid grid-cols-7 gap-1.5" role="group" aria-label="Week">{weekLayout(w.profile, day).map((d) => { const done = w.logs.some((l) => l.day === d.date && l.kind !== "rest"); return <a key={d.date} href={"#/train/" + d.date} aria-current={d.date === day ? "date" : undefined} aria-label={`${pretty(d.date)}: ${d.kind === "rest" ? "rest" : "training"}${done ? ", done" : ""}`} className={`flex min-h-[62px] flex-col items-center justify-center border text-[13px] ${d.date === day ? "border-amber bg-[#1f1b10]" : "border-line bg-coal"}`}><span className="text-ash">{DAYS[dow(d.date)]}</span><span className="num font-semibold">{Number(d.date.slice(8))}</span><span className="mt-1 h-1.5 w-5" style={{ background: done ? "#9db188" : d.kind === "rest" ? "transparent" : "#3b453f" }} /></a>; })}</div>
      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Panel n="01" title={log && log.kind !== "rest" ? "Done: " + log.title : x.title} className={day === w.today ? "hot" : ""}>
          {log && log.kind !== "rest" ? <p className="mb-4 text-moss">Logged {Math.round(log.activeSec / 60)} active minutes{log.rpe ? ` at effort ${log.rpe}/10` : ""}. {Math.round(log.completion * 100)}% of planned sets.</p> : day === w.today && (active ? <a className="btn go mb-4 w-full" href="#/live">Resume workout</a> : <button className="btn go mb-4 w-full" onClick={() => startWorkout(x)}>Start workout</button>)}
          <WorkoutCard x={x} />
        </Panel>
        <div className="space-y-4">
          <Panel n="02" title="Adjust this day"><p className="small muted mb-3">Pick what is true. The session changes. Nothing gets added to tomorrow.</p><Seg label="Adjust this day" value={ov?.mode ?? "planned"} options={MODES} onChange={(m) => (m === "planned" ? del("override", day) : put<Override>("override", day, { mode: m }))} /></Panel>
          <Panel n="03" title="Quick log"><QuickLog day={day} /></Panel>
          <Panel n="04" title="Timers"><div className="grid gap-2"><a className="btn" href="#/live/bike">Concept2 session</a><a className="btn" href="#/live/interval">Interval timer</a><a className="btn" href="#/train/tests">Test modes</a></div></Panel>
        </div>
      </div>
      <div className="mt-4 flex justify-between gap-2"><a className="btn sm" href={"#/train/" + addDays(wk, -7)}>Previous week</a>{day !== w.today && <a className="btn sm" href="#/train">Today</a>}<a className="btn sm" href={"#/train/" + addDays(wk, 7)}>Next week</a></div>
    </>
  );
}
function QuickLog({ day }: { day: string }) {
  const [k, setK] = useState<"run" | "bike">("run"), [m, setM] = useState(""), [mi, setMi] = useState(""), [ok, setOk] = useState("");
  return <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); const min = parseTime(m.includes(":") ? m : m + ":00"); if (!min || (k === "run" && !(Number(mi) > 0))) return setOk("Enter minutes" + (k === "run" ? " and miles." : ".")); const plan: Workout = { id: "quick", date: day, kind: k, title: k === "run" ? "Logged run" : "Logged ride", purpose: "", agencies: ["all"], phase: 0, warmup: [], items: [], cooldown: [], minutes: Math.round(min / 60), difficulty: 0, notes: [] }; put("workout", uid(), { planId: "quick", day, title: plan.title, kind: k, plan, sets: {}, startedAt: Date.now(), finishedAt: Date.now(), activeSec: min, miles: k === "run" ? Number(mi) : undefined, bikeMin: k === "bike" ? Math.round(min / 60) : undefined, completion: 1 }); setM(""); setMi(""); setOk("Logged."); }}>
    <Seg label="Activity" value={k} onChange={setK} options={[["run", "Run"], ["bike", "Bike"]]} /><div className="grid grid-cols-2 gap-3"><Field label="Time (min or m:ss)" value={m} onChange={(e) => setM(e.target.value)} />{k === "run" && <Field label="Miles" inputMode="decimal" value={mi} onChange={(e) => setMi(e.target.value)} />}</div><button className="btn w-full">Log it</button><p className="small muted" role="status">{ok}</p></form>;
}
function Tests({ w }: { w: Full }) {
  const p = w.profile, [e, setE] = useState<EventId>("run15"), [v, setV] = useState(""), [d, setD] = useState(w.today), [err, setErr] = useState("");
  const modes: EventId[] = ["run15", "sprint300", "pushups1", "pushupsMax", "situps1", "pullups", "plank", "agility", "swim25", "mile"];
  function save(ev: React.FormEvent) {
    ev.preventDefault();
    const u = EVENTS[e].unit, n = u === "pass" ? 1 : u === "time" ? parseTime(v) : /^\d{1,3}$/.test(v.trim()) ? Number(v) : null;
    if (n === null || (u === "time" && n <= 0)) return setErr(u === "time" ? "Use m:ss, or seconds like 52.4." : "Use a whole number.");
    if (!isDate(d) || d > w.today) return setErr("Pick a date that has happened.");
    put<Perf>("perf", `m:${d}:${e}`, { event: e, value: n, date: d, kind: w.perf.some((x) => x.event === e) ? "test" : "baseline" });
    setV(""); setErr("Saved.");
  }
  return (
    <>
      <PageHead back="train" title="Assessments" sub="Real numbers only. Never test more than the day calls for, and skip any test if you are in pain or sick." />
      <Panel n="01" title="Two-week baseline"><p className="muted mb-2">Spread out on purpose. Do the easy tests first.</p>{BASELINE.map((b) => <div key={b.day} className="row !items-start"><span className="num w-24 flex-none text-ash">{pretty(addDays(p.programStart!, b.day), { month: "short", day: "numeric" })}</span><span><span className="block font-medium">{b.events.map((x) => EVENTS[x].name + (w.perf.some((q) => q.event === x) ? " (done)" : "")).join(" and ")}</span><span className="small muted">{b.note}</span></span></div>)}</Panel>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel n="02" title="Run a test now"><div className="grid gap-2 sm:grid-cols-2">{modes.map((m) => <a key={m} className="btn" href={"#/live/test/" + m}>{EVENTS[m].name}</a>)}</div></Panel>
        <Panel n="03" title="Enter a past result"><form onSubmit={save} className="space-y-3"><Pick label="Event" value={e} onChange={(x) => setE(x.target.value as EventId)} options={modes.map((m) => [m, EVENTS[m].name])} />{EVENTS[e].unit !== "pass" ? <Field label={EVENTS[e].unit === "time" ? "Time (m:ss or seconds)" : "Reps"} value={v} onChange={(x) => setV(x.target.value)} /> : <p className="small muted">Saves a completed 25 m swim in T-shirt and swimsuit.</p>}<Field label="Date" type="date" max={w.today} value={d} onChange={(x) => setD(x.target.value)} /><button className="btn go w-full">Save result</button><p role="status" className="small muted">{err}</p></form></Panel>
      </div>
      <Panel n="04" title="All results" className="mt-4">{w.perf.length ? <div className="scrollx" tabIndex={0} role="region" aria-label="Scrollable table"><table className="t"><thead><tr><th>Date</th><th>Event</th><th>Result</th><th><span className="sr-only">Delete</span></th></tr></thead><tbody>{[...w.perf].sort((a, b) => (a.date < b.date ? 1 : -1)).map((x) => { const id = (x as Perf & { id: string }).id; return <tr key={id}><td className="num">{pretty(x.date)}</td><td>{EVENTS[x.event].name}</td><td className="num font-semibold">{show(x.event, x.value)}</td><td><button className="btn sm stop" onClick={() => confirm("Delete this result?") && del("perf", id)}>Delete</button></td></tr>; })}</tbody></table></div> : <p className="muted">Baseline required. Nothing logged yet.</p>}</Panel>
    </>
  );
}
function Plan({ w }: { w: Full }) {
  const p = w.profile, ex = examDate(p), spans = phasePlan(p.programStart!, ex), cur = phaseOn(w.today, p.programStart!, ex);
  const what = ["", "Easy running, clean technique, joints and tendons first. Baseline tests are spread out.", "Intervals start. Strength volume rises to four sets.", "Test-pace running, course skills, clothed swim.", "One full rehearsal in official order. Everything else easy.", "Volume falls, speed stays. Sleep is the training.", "Hold fitness, build toward academy demands."];
  return (
    <>
      <PageHead back="train" title="Program" sub={`Built backward from ${pretty(ex)}. Change the date and every phase moves.`} />
      <Panel n="01" title="Phases">{spans.map((s) => <div key={s.phase} className="row !items-start"><span className={"num w-8 flex-none text-[22px] font-semibold " + (s.phase === cur ? "amber" : "text-ash")}>{s.phase}</span><span><span className="block font-medium">{PHASES[s.phase]}{s.phase === cur ? " (now)" : ""}</span><span className="num small muted block">{s.phase === 6 ? `After ${pretty(ex)}` : `${pretty(s.start, { month: "short", day: "numeric" })} to ${pretty(s.end, { month: "short", day: "numeric" })}`}</span><span className="small">{what[s.phase]}</span></span></div>)}</Panel>
      <Panel n="02" title="Next 14 days" className="mt-4">{Array.from({ length: 14 }, (_, i) => addDays(w.today, i)).map((d) => { const x = buildWorkout(d, w.inputs(d)); return <a key={d} className="row" href={"#/train/" + d}><span className="num w-24 flex-none text-ash">{pretty(d, { weekday: "short", month: "short", day: "numeric" })}</span><span className="ttl flex-1">{x.title}</span><span className="num small muted">{x.minutes} min</span></a>; })}</Panel>
      <Panel n="03" title="How the program adapts" className="mt-4"><ul className="list-disc space-y-2 pl-5"><li>Your working level goes up one step only after a week with at least 60% of sessions done. A missed week repeats. Nothing is doubled.</li><li>Rep targets start at half of your tested maximum and rise at most to 70%.</li><li>Run paces come from your latest logged run, not from the standard you want.</li><li>Illness or pain in the check-in cancels training. Poor sleep, soreness or low energy cuts sets by about 40%.</li><li>These are general training principles, not medical advice.</li></ul></Panel>
    </>
  );
}
function History({ w }: { w: Full }) {
  const logs = [...w.logs].sort((a, b) => b.finishedAt - a.finishedAt), wk = weekStart(w.today);
  const weeks = Array.from({ length: 8 }, (_, i) => addDays(wk, -7 * (7 - i)));
  const sum = (s: string, k: "miles" | "bikeMin") => Math.round(w.logs.filter((l) => l.day >= s && l.day <= addDays(s, 6)).reduce((a, l) => a + (l[k] ?? 0), 0) * 10) / 10;
  return (
    <>
      <PageHead back="train" title="Training history" />
      <div className="grid gap-4 lg:grid-cols-2"><Panel title="Weekly running miles"><Bars label="Last 8 weeks" data={weeks.map((s) => ({ k: pretty(s, { month: "numeric", day: "numeric" }), v: sum(s, "miles") }))} /></Panel><Panel title="Weekly bike minutes"><Bars label="Last 8 weeks" data={weeks.map((s) => ({ k: pretty(s, { month: "numeric", day: "numeric" }), v: sum(s, "bikeMin") }))} /></Panel></div>
      <Panel title="Sessions" className="mt-4">{logs.length ? logs.map((l) => <Details key={(l as typeof l & { id: string }).id} title={<><span className="block">{l.title}</span><span className="num small block font-normal text-ash">{pretty(l.day)}, {Math.round(l.activeSec / 60)} min{l.rpe ? `, effort ${l.rpe}/10` : ""}{l.miles ? `, ${l.miles} mi` : ""}</span></>}>
        {!!l.plan.items.length && <div className="scrollx" tabIndex={0} role="region" aria-label="Scrollable table"><table className="t"><thead><tr><th>Exercise</th><th>Planned</th><th>Actual</th></tr></thead><tbody>{l.plan.items.map((i, n) => <tr key={n}><td>{i.name}</td><td className="num">{itemLine(i)}</td><td className="num">{Array.from({ length: i.sets }, (_, s) => { const r = l.sets[`${n}.${s}`]; return !r || r.skipped ? "skip" : r.reps !== undefined ? r.reps : r.sec !== undefined ? clock(r.sec, i.test === "sprint300" || i.test === "agility") : "done"; }).join(", ")}</td></tr>)}</tbody></table></div>}
        {l.note && <p className="mt-2">{l.note}</p>}{l.pain && <p className="alertx mt-2">Pain was reported.</p>}
        <div className="mt-3"><button className="btn sm stop" onClick={() => confirm("Delete this session?") && del("workout", (l as typeof l & { id: string }).id)}>Delete session</button></div></Details>) : <p className="muted">No sessions logged yet.</p>}</Panel>
    </>
  );
}
