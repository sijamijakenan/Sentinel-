"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { all, del, get, put } from "@/lib/store";
import { Area, Check, Field, Insignia } from "./ui";
import { go, markOrder, useNow, useWorld } from "./world";
import { clock, dayOf } from "@/lib/dates";
import { EVENTS, standards, show, target, type EventId } from "@/lib/standards";
import type { ActiveWorkout, Item, Perf, SetLog, Workout, WorkoutLog } from "@/lib/types";
import { itemLine, startWorkout } from "./train";

type Step = { t: "list"; title: string; lines: string[] } | { t: "set"; i: number; s: number; item: Item };
const steps = (w: Workout): Step[] => [...(w.warmup.length ? [{ t: "list" as const, title: "Warm-up", lines: w.warmup }] : []), ...w.items.flatMap((item, i) => Array.from({ length: item.sets }, (_, s) => ({ t: "set" as const, i, s, item }))), ...(w.cooldown.length ? [{ t: "list" as const, title: "Cooldown", lines: w.cooldown }] : [])];
const TEST: Partial<Record<EventId, { limit?: number; how: string }>> = {
  run15: { how: "1.5 miles, six laps of a standard track. Tap Lap each time around." }, mile: { how: "One mile, four laps of a standard track." }, sprint300: { how: "300 meters from a standing start. Have someone else hold the phone if you can." },
  pushups1: { limit: 60, how: "One minute. Chest to a 4-inch block, elbows locked at the top. Rest only in the up position." }, situps1: { limit: 60, how: "One minute. Ankles held, fingers behind neck, shoulder blades touch each rep." },
  pushupsMax: { how: "Untimed and continuous, FBI form. The test ends when you stop moving." }, pullups: { how: "Dead hang, palms away, chin over the bar, full extension." }, plank: { how: "Forearms down, body straight. Stop the clock when form breaks." },
  agility: { how: "Only log this if your layout has all nine POST tasks over 870 feet. Otherwise it is practice, not a result." }, swim25: { how: "25 meters in a T-shirt and swimsuit. A lifeguard or capable adult must be watching. No breath-holding drills." },
};
const plan = (o: Partial<Workout>): Workout => ({ id: "x", date: dayOf(), kind: "run", title: "", purpose: "", agencies: ["all"], phase: 0, warmup: [], items: [], cooldown: [], minutes: 10, difficulty: 5, notes: [], ...o });
const testPlan = (e: EventId) => plan({ id: `test:${dayOf()}:${e}`, kind: e === "swim25" ? "swim" : e === "agility" ? "agility" : EVENTS[e].unit === "time" && e !== "plank" ? "run" : "strength", title: EVENTS[e].name + " test", warmup: e === "swim25" ? ["Confirm who is watching you", "Easy movement in shallow water, 3 min"] : ["Easy movement, 5 min", "Dynamic stretches, 3 min", "Two short practice efforts at half speed"], items: [{ name: EVENTS[e].name, kind: "test", test: e, sets: 1, restSec: 0, how: TEST[e]!.how, sub: "Stop if anything hurts", supervised: e === "swim25" }] });

let ctx: AudioContext | null = null;
function alertUser(sound: boolean, vib: boolean, long = false) {
  if (sound && ctx) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = long ? 880 : 620; g.gain.setValueAtTime(0.25, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (long ? 0.7 : 0.2)); o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.8); }
  if (vib) navigator.vibrate?.(long ? [200, 100, 200] : 80);
}
export function Live({ arg }: { arg: string[] }) {
  const w = useWorld(), a = all<ActiveWorkout>("active")[0], asked = useRef(false);
  useEffect(() => {
    if (!arg[0] || asked.current) return; asked.current = true;
    if (get<ActiveWorkout>("active", "current") && !confirm("A workout is already in progress. Discard it and start this one?")) return go("live");
    if (arg[0] === "test" && arg[1] in EVENTS) startWorkout(testPlan(arg[1] as EventId));
    else if (arg[0] === "bike") startWorkout(plan({ id: `bike:${Date.now()}`, kind: "bike", title: "Concept2 session", warmup: ["5 min easy spin, damper 3–5"], items: [{ name: "Steady BikeErg", kind: "steady", sets: 1, sec: 1800, restSec: 0, pace: "Effort 4–5 of 10, 80–90 rpm", how: "Stop early or keep going. The logged time is what you did.", sub: "Brisk walk" }] }));
    else if (arg[0] === "interval") startWorkout(plan({ id: `int:${Date.now()}`, title: "Intervals", warmup: ["5 min easy movement"], items: [{ name: "Work interval", kind: "interval", sets: 8, sec: 60, restSec: 60, how: "Even effort. The last rep should match the first.", sub: "Lower the pace" }] }));
    else go("train");
  }, [arg]);
  if (!a) return <div className="grid min-h-dvh place-items-center p-6 text-center"><div><Insignia size={56} className="mx-auto" /><p className="my-4">{arg[0] ? "Preparing" : "No workout in progress."}</p><a className="btn" href="#/train">Go to Train</a></div></div>;
  return <Session key={a.startedAt} a={a} w={w} />;
}
function Session({ a, w }: { a: ActiveWorkout & { id: string }; w: ReturnType<typeof useWorld> }) {
  const now = useNow(100), p = w.profile, st = steps(a.plan), paused = a.runningSince === undefined;
  const save = useCallback((x: Partial<ActiveWorkout>) => { const c = get<ActiveWorkout>("active", "current"); if (c) put<ActiveWorkout>("active", "current", { ...c, ...x }); }, []);
  const step = st[a.step], last = a.step >= st.length, tm = a.timer, el = tm ? tm.accMs + (tm.startedAt && !paused ? now - tm.startedAt : 0) : 0;
  const key = step?.t === "set" ? `${step.i}.${step.s}` : "", item = step?.t === "set" ? step.item : null;
  const limit = item ? (item.kind === "hold" || item.kind === "interval" || item.kind === "steady" ? item.sec : item.test ? TEST[item.test]?.limit : undefined) : undefined;
  const rest = a.restLeftMs !== undefined ? a.restLeftMs / 1000 : a.restEndsAt ? Math.max(0, (a.restEndsAt - now) / 1000) : 0;
  const [reps, setReps] = useState<number | null>(null), [ok, setOk] = useState(false), fired = useRef("");
  const total = a.activeMs + (a.runningSince ? now - a.runningSince : 0);
  // Keep the screen awake where supported. Timers use timestamps, so they stay right if the phone sleeps.
  useEffect(() => { let l: WakeLockSentinel | undefined; const on = () => { if (document.visibilityState === "visible") navigator.wakeLock?.request("screen").then((x) => (l = x)).catch(() => {}); }; on(); document.addEventListener("visibilitychange", on); return () => { document.removeEventListener("visibilitychange", on); l?.release().catch(() => {}); }; }, []);
  const advance = (log: SetLog, noRest?: boolean) => {
    const more = st[a.step + 1]?.t === "set";
    save({ sets: { ...a.sets, [key]: log }, step: a.step + 1, timer: undefined, restLeftMs: undefined, restEndsAt: more && !noRest && item!.restSec ? Date.now() + item!.restSec * 1000 : undefined });
    setReps(null); setOk(false);
  };
  useEffect(() => {
    if (paused) return;
    if (limit && tm?.startedAt && el / 1000 >= limit && fired.current !== key + "t") { fired.current = key + "t"; alertUser(p.sound, p.vibrate, true); if (item!.kind === "test") save({ timer: { ...tm, startedAt: undefined, accMs: limit * 1000 } }); else advance({ sec: limit, done: true }); }
    if (a.restEndsAt && rest <= 0) { alertUser(p.sound, p.vibrate, true); save({ restEndsAt: undefined }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now]);
  const unlock = () => { if (p.sound) { ctx ??= new AudioContext(); void ctx.resume(); } };
  const toggle = () => { unlock(); if (tm?.startedAt) save({ timer: { ...tm, startedAt: undefined, accMs: el } }); else save({ timer: { laps: [], ...tm, accMs: tm?.accMs ?? 0, startedAt: Date.now() } }); };
  const pause = () => { const t = Date.now(); if (paused) save({ runningSince: t, restEndsAt: a.restLeftMs !== undefined ? t + a.restLeftMs : a.restEndsAt, restLeftMs: undefined, timer: tm?.startedAt ? { ...tm, startedAt: t } : tm }); else save({ runningSince: undefined, activeMs: total, restLeftMs: a.restEndsAt ? Math.max(0, a.restEndsAt - t) : undefined, timer: tm?.startedAt ? { ...tm, accMs: el, startedAt: t } : tm }); };
  const quit = () => { if (confirm("Discard this workout? Nothing will be logged.")) { del("active", "current"); go("train"); } };
  if (last) return <Finish a={a} total={total} w={w} back={() => save({ step: Math.max(0, st.length - 1) })} />;
  const big = limit ? Math.max(0, limit - el / 1000) : el / 1000, laps = tm?.laps ?? [];
  const isRun = item && (item.kind === "distance" || (item.test && ["run15", "mile", "sprint300"].includes(item.test)));
  const tenths = !!(item?.test && EVENTS[item.test].tenths) || (item?.kind === "distance" && (item.meters ?? 0) <= 400);
  const needsWatch = item?.supervised && !ok;
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-[max(10px,env(safe-area-inset-top))]">
      <header className="flex items-center justify-between border-b border-line pb-2"><button className="btn sm" onClick={() => go("train")} aria-label="Leave and keep progress">Leave</button><div className="text-center"><div className="num text-[19px] font-semibold">{clock(total / 1000)}</div><div className="text-[12.5px] text-ash">Step {a.step + 1} of {st.length}</div></div><button className="btn sm" onClick={pause}>{paused ? "Resume" : "Pause"}</button></header>
      <div className="mt-2 h-1 bg-line"><div className="h-full bg-amber" style={{ width: `${(a.step / st.length) * 100}%` }} /></div>
      {paused && <p role="status" className="amber mt-3 text-center font-medium">Paused. Progress is saved.</p>}
      <div className="flex flex-1 flex-col justify-center py-5">
        {a.restEndsAt ? (
          <div className="text-center"><div className="head text-[26px] text-moss">Rest</div><div className="num text-[104px] font-semibold leading-none" role="timer">{clock(Math.ceil(rest))}</div><p className="muted mt-3">Next: {item?.name}{step.t === "set" && step.item.sets > 1 ? `, set ${step.s + 1} of ${step.item.sets}` : ""}</p><div className="mt-6 grid grid-cols-2 gap-3"><button className="btn" onClick={() => save(paused ? { restLeftMs: (a.restLeftMs ?? 0) + 30_000 } : { restEndsAt: a.restEndsAt! + 30_000 })}>Add 30 s</button><button className="btn go" onClick={() => save({ restEndsAt: undefined, restLeftMs: undefined })}>Skip rest</button></div></div>
        ) : step.t === "list" ? (
          <><h1 className="text-[44px]">{step.title}</h1><ul className="mt-4 space-y-3">{step.lines.map((l) => <li key={l} className="flex gap-3 text-[18px]"><span className="mt-[11px] h-1.5 w-3 flex-none bg-ranger" />{l}</li>)}</ul><button className="btn go mt-8 min-h-[60px] w-full text-[21px]" onClick={() => { unlock(); save({ step: a.step + 1 }); }}>{step.title} done</button></>
        ) : (
          <>
            <h1 className="text-[40px]">{item!.name}</h1><div className="num mt-1 text-[17px] text-amber">{step.item.sets > 1 ? `Set ${step.s + 1} of ${step.item.sets}: ` : ""}{itemLine({ ...item!, sets: 1 })}</div>{item!.pace && <p className="mt-1 text-[17px]">{item!.pace}</p>}<p className="muted mt-2">{item!.how}</p>
            {item!.supervised && <div className="panel hot mt-4"><Check on={ok} onChange={setOk} label="A lifeguard or capable adult is watching me now" detail="Water I can stand in or a guarded lane. No underwater distance or breath-holding." /></div>}
            {!needsWatch && (item!.kind === "reps" ? <RepEntry n={reps ?? a.sets[key]?.reps ?? item!.reps ?? 0} set={setReps} done={(n) => advance({ reps: n, done: true })} label="Set done" /> : (
              <div className="mt-6">
                {item!.test !== "swim25" && item!.test !== "pullups" && <><div className="num text-center text-[clamp(72px,24vw,120px)] font-semibold leading-none" role="timer">{clock(limit ? Math.ceil(big) : big, tenths && !limit)}</div>
                  <div className="mt-5 grid grid-cols-2 gap-3"><button className={"btn min-h-[60px] text-[21px] " + (tm?.startedAt ? "" : "go")} disabled={paused} onClick={toggle}>{tm?.startedAt ? "Stop" : el ? "Continue" : "Start"}</button>{isRun && tm?.startedAt ? <button className="btn min-h-[60px] text-[21px]" onClick={() => save({ timer: { ...tm, laps: [...laps, el] } })}>Lap</button> : <button className="btn min-h-[60px]" disabled={!el || !!tm?.startedAt} onClick={() => save({ timer: undefined })}>Reset</button>}</div></>}
                {!!laps.length && <ol className="num mt-4 grid grid-cols-2 gap-x-6 text-[15px]">{laps.map((l, i) => <li key={i} className="flex justify-between border-b border-line py-1"><span className="text-ash">Lap {i + 1}</span>{clock((l - (laps[i - 1] ?? 0)) / 1000, true)}</li>)}</ol>}
                <TestDone item={item!} el={el} running={!!tm?.startedAt} laps={laps} reps={reps} setReps={setReps} advance={advance} limit={limit} />
              </div>))}
            <details className="mt-5"><summary className="inline-flex min-h-11 cursor-pointer items-center text-ash">Skip or substitute</summary><p className="small mb-3">Substitute: {item!.sub}</p><div className="grid grid-cols-2 gap-3"><button className="btn sm" onClick={() => advance({ done: true, subbed: true }, false)}>Did substitute</button><button className="btn sm" onClick={() => advance({ skipped: true }, true)}>Skip this set</button></div></details>
          </>
        )}
      </div>
      <footer className="flex items-center justify-between border-t border-line pt-2"><button className="btn sm" disabled={!a.step} onClick={() => save({ step: a.step - 1, timer: undefined, restEndsAt: undefined, restLeftMs: undefined })}>Back</button><button className="btn sm stop" onClick={quit}>Discard</button><button className="btn sm" onClick={() => save({ step: st.length, timer: undefined, restEndsAt: undefined, restLeftMs: undefined })}>Finish</button></footer>
    </main>
  );
}
function RepEntry({ n, set, done, label }: { n: number; set: (n: number) => void; done: (n: number) => void; label: string }) {
  return <div className="mt-6"><div className="flex items-center justify-between gap-3"><button className="btn min-h-[72px] flex-1 text-[34px]" aria-label="One less" onClick={() => set(Math.max(0, n - 1))}>−</button><div className="w-36 text-center"><input aria-label="Reps" inputMode="numeric" className="num w-full bg-transparent text-center text-[76px] font-semibold leading-none outline-none" value={n} onFocus={(e) => e.target.select()} onChange={(e) => set(Math.min(999, Number(e.target.value.replace(/\D/g, "")) || 0))} /><div className="small muted">reps</div></div><button className="btn min-h-[72px] flex-1 text-[34px]" aria-label="One more" onClick={() => set(n + 1)}>+</button></div><button className="btn go mt-5 min-h-[60px] w-full text-[21px]" onClick={() => done(n)}>{label}</button></div>;
}
function TestDone({ item, el, running, laps, reps, setReps, advance, limit }: { item: Item; el: number; running: boolean; laps: number[]; reps: number | null; setReps: (n: number) => void; advance: (l: SetLog) => void; limit?: number }) {
  if (item.kind !== "test") return !running && el > 0 ? <button className="btn go mt-3 min-h-[60px] w-full text-[21px]" onClick={() => advance({ sec: Math.round(el / 100) / 10, done: true, laps })}>Save {item.kind === "distance" ? "time" : "and continue"}</button> : item.kind === "distance" && !running ? <button className="btn mt-3 w-full" onClick={() => advance({ done: true })}>Done without timing</button> : null;
  if (running) return null;
  if (item.test === "swim25") return <button className="btn go min-h-[60px] w-full text-[21px]" onClick={() => advance({ reps: 1, done: true })}>I completed the 25 m</button>;
  const rep = EVENTS[item.test!].unit === "reps";
  if (rep && (item.test === "pullups" || el > 0) && (!limit || el / 1000 >= limit || el > 0)) return <RepEntry n={reps ?? 0} set={setReps} done={(n) => advance({ reps: n, done: true })} label="Save result" />;
  return !rep && el > 0 ? <><button className="btn go mt-3 min-h-[60px] w-full text-[21px]" onClick={() => advance({ sec: Math.round(el / 100) / 10, done: true, laps })}>Save {clock(el / 1000, true)}</button>{item.test === "agility" && <button className="btn mt-3 w-full" onClick={() => advance({ sec: Math.round(el / 100) / 10, done: true, subbed: true })}>Course was incomplete, save as practice</button>}</> : null;
}
function Finish({ a, total, w, back }: { a: ActiveWorkout; total: number; w: ReturnType<typeof useWorld>; back: () => void }) {
  const pl = a.plan, sets = pl.items.reduce((n, i) => n + i.sets, 0), done = Object.values(a.sets).filter((s) => s.done).length;
  const meters = pl.kind === "swim" ? 0 : pl.items.reduce((m, i, n) => m + Array.from({ length: i.sets }, (_, s) => a.sets[`${n}.${s}`]).filter((x) => x?.done && !x.subbed).length * (i.kind === "distance" ? (i.meters ?? 0) : i.test === "run15" ? 2414 : i.test === "mile" ? 1609 : i.test === "sprint300" ? 300 : 0), 0);
  const bikeSec = pl.kind === "bike" ? Object.values(a.sets).reduce((s, x) => s + (x.sec ?? 0), 0) : 0;
  const [rpe, setRpe] = useState<number>(), [mi, setMi] = useState(meters ? String(Math.round((meters / 1609) * 100) / 100) : ""), [bk, setBk] = useState(bikeSec ? String(Math.round(bikeSec / 60)) : ""), [pain, setPain] = useState(false), [note, setNote] = useState("");
  const tests = pl.items.map((i, n) => ({ i, r: a.sets[`${n}.0`] })).filter((x) => x.i.test && x.r?.done && !x.r.subbed);
  const today = dayOf(a.startedAt);
  function save() {
    const id = pl.id.startsWith("test:") || pl.id.includes(":") ? `${pl.id}:${a.startedAt}` : pl.id;
    for (const { i, r } of tests) { const e = i.test!, v = EVENTS[e].unit === "time" ? r!.sec : r!.reps; if (v !== undefined && v > 0) put<Perf>("perf", `t:${a.startedAt}:${e}`, { event: e, value: v, date: today, kind: w.perf.some((x) => x.event === e) ? "test" : "baseline", note: "Live test" }); }
    put<WorkoutLog>("workout", id, { planId: pl.id, day: today, title: pl.title, kind: pl.kind, plan: pl, sets: a.sets, startedAt: a.startedAt, finishedAt: Date.now(), activeSec: Math.round(total / 1000), rpe, miles: Number(mi) || undefined, bikeMin: Number(bk) || undefined, pain, note: note.trim() || undefined, completion: sets ? done / sets : 1 });
    if (done) markOrder(today, "workout");
    del("active", "current"); go("train");
  }
  return (
    <main className="mx-auto max-w-xl px-4 pb-16 pt-[max(24px,env(safe-area-inset-top))]"><h1 className="text-[44px]">Session complete</h1><p className="muted">{pl.title}</p>
      <div className="panel mt-4 grid grid-cols-2 gap-4"><div><div className="small muted">Active time</div><div className="num text-[27px] font-semibold">{clock(total / 1000)}</div></div><div><div className="small muted">Sets done</div><div className="num text-[27px] font-semibold">{done}/{sets}</div></div>{tests.map(({ i, r }) => { const e = i.test!, v = (EVENTS[e].unit === "time" ? r!.sec : r!.reps) ?? 0, s = standards("gadnr", w.profile.sex, 30)!.find((x) => x.event === e); return <div key={e} className="col-span-2 border-t border-line pt-3"><div className="small muted">{EVENTS[e].name}</div><div className="num text-[27px] font-semibold text-amber">{show(e, v)}</div>{s && EVENTS[e].unit === "time" && <div className="small muted">DNR limit {show(e, s.min)}, your target {show(e, target(s, w.profile.bufferPct))}</div>}</div>; })}</div>
      <div className="panel mt-4 space-y-4"><div><div className="lab">How hard was it? (1 easy, 10 maximum)</div><div role="group" aria-label="Effort" className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">{Array.from({ length: 10 }, (_, i) => i + 1).map((n) => <button key={n} aria-pressed={rpe === n} className={"btn sm num !px-0 " + (rpe === n ? "on" : "")} onClick={() => setRpe(n)}>{n}</button>)}</div></div>
        <div className="grid grid-cols-2 gap-3">{["run", "agility", "mock"].includes(pl.kind) && <Field label="Miles run" inputMode="decimal" value={mi} onChange={(e) => setMi(e.target.value)} />}{pl.kind === "bike" && <Field label="Bike minutes" inputMode="numeric" value={bk} onChange={(e) => setBk(e.target.value)} />}</div>
        <Check on={pain} onChange={setPain} label="Something hurt beyond normal effort" detail="Log it in tomorrow’s check-in too, so training stops until it settles." /><Area label="Notes" value={note} onChange={(e) => setNote(e.target.value)} /></div>
      <div className="mt-5 flex gap-3"><button className="btn" onClick={back}>Back</button><button className="btn go flex-1" onClick={save}>Save session</button></div></main>
  );
}
