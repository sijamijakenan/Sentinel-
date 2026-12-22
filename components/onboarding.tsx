"use client";
import { useRef, useState } from "react";
import { Area, Check, Field, Insignia, Pick, Seg } from "./ui";
import { go, profileOf, saveProfile, TRACKERS } from "./world";
import { DAYS, TZ, addDays, dayOf, isDate, parseTime } from "@/lib/dates";
import { importAll, put, uid } from "@/lib/store";
import type { Perf, Profile } from "@/lib/types";
import { EVENTS, type EventId } from "@/lib/standards";

export const EQUIP: [string, string][] = [["bike", "Concept2 stationary bike"], ["routes", "Outdoor running routes"], ["track", "Measured track"], ["pullupbar", "Pull-up bar"], ["bands", "Resistance bands"], ["dumbbells", "Dumbbells or kettlebell"], ["sandbag", "Sandbag or drag weight"], ["gym", "Gym membership"], ["bench", "Bench or plyo box"]];
const TESTS: [EventId, string][] = [["mile", "1-mile time (m:ss)"], ["run15", "1.5-mile time (m:ss)"], ["sprint300", "300 m sprint (seconds)"], ["pushupsMax", "Max strict push-ups"], ["pushups1", "Push-ups in 1 minute"], ["situps1", "Sit-ups in 1 minute"], ["pullups", "Strict pull-ups"], ["plank", "Plank hold (m:ss)"]];
export function Onboarding() {
  const [step, setStep] = useState(0), [p, setP] = useState<Profile>(profileOf), [t, setT] = useState<Record<string, string>>({}), [err, setErr] = useState(""), file = useRef<HTMLInputElement>(null);
  const set = (x: Partial<Profile>) => setP((o) => ({ ...o, ...x }));
  const num = (k: keyof Profile) => ({ value: (p[k] as number | undefined) ?? "", inputMode: "decimal" as const, onChange: (e: { target: { value: string } }) => set({ [k]: e.target.value === "" ? undefined : Number(e.target.value.replace(/[^\d.]/g, "")) } as Partial<Profile>) });
  const txt = (k: keyof Profile) => ({ value: (p[k] as string | undefined) ?? "", onChange: (e: { target: { value: string } }) => set({ [k]: e.target.value } as Partial<Profile>) });
  const start = () => { const t = dayOf(); return Number(new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "2-digit", hourCycle: "h23" }).format(Date.now())) >= 12 ? addDays(t, 1) : t; };
  async function load(f?: File) {
    if (!f) return;
    setErr("");
    try {
      await importAll(await f.text());
      const q = profileOf();
      if (q.name.trim() && isDate(q.dob)) { saveProfile({ onboarded: true, programStart: q.programStart ?? start() }); go("command"); } else setP(q);
    } catch (e) { setErr(e instanceof Error && e.message.startsWith("That is not") ? e.message : "This browser would not save the file. Turn off private browsing and try again."); }
    if (file.current) file.current.value = "";
  }
  function next() {
    setErr("");
    if (step === 0 && (!p.name.trim() || !isDate(p.dob))) return setErr("Name and date of birth are needed. Your age sets the official standards.");
    if (step === 2 && !p.trainDays.length) return setErr("Pick at least one training day.");
    if (step === 3) for (const [e, v] of Object.entries(t)) if (v.trim() && (EVENTS[e as EventId].unit === "time" ? parseTime(v) === null : !/^\d{1,3}$/.test(v.trim()))) return setErr(`Check “${EVENTS[e as EventId].name}”. Use m:ss for times and whole numbers for reps.`);
    if (step < 4) { setStep(step + 1); scrollTo(0, 0); return; }
    const today = dayOf();
    for (const [e, v] of Object.entries(t)) if (v.trim()) put<Perf>("perf", uid(), { event: e as EventId, value: EVENTS[e as EventId].unit === "time" ? parseTime(v)! : Number(v), date: today, kind: "baseline", note: "Entered during onboarding" });
    saveProfile({ ...p, onboarded: true, programStart: p.programStart ?? start() });
    go("command");
  }
  const titles = ["Who is training", "Body and health", "Days, time and equipment", "Known numbers", "Faith, focus and target"];
  return (
    <main className="mx-auto max-w-2xl px-4 pb-28 pt-[max(24px,env(safe-area-inset-top))]">
      <div className="mb-5 flex items-center gap-4"><Insignia size={48} /><div><div className="num small text-ash">Step {step + 1} of 5</div><h1 className="text-[32px]">{titles[step]}</h1></div></div>
      <div className="mb-5 grid grid-cols-5 gap-1.5" aria-hidden="true">{titles.map((_, i) => <div key={i} className={"h-1 " + (i <= step ? "bg-amber" : "bg-line")} />)}</div>
      <div className="panel space-y-5">
        {step === 0 && <><div><input ref={file} type="file" accept=".json,application/json" className="sr-only" aria-label="Profile file" onChange={(e) => load(e.target.files?.[0])} /><button type="button" className="btn go w-full" onClick={() => file.current?.click()}>Load my profile file</button><p className="small muted mt-2">Skips these questions. Or type your details below. Everything stays on this device.</p></div><Field label="Full name" {...txt("name")} /><Field label="Date of birth" type="date" {...txt("dob")} /><Pick label="Scoring category used by the agencies" value={p.sex} onChange={(e) => set({ sex: e.target.value as Profile["sex"] })} options={[["male", "Male"], ["female", "Female"]]} /><Field label="Location" {...txt("location")} /><Field label="Education" {...txt("education")} /><Area label="Professional background" {...txt("background")} /></>}
        {step === 1 && <><p className="muted">Leave anything you do not know blank.</p><div className="grid grid-cols-2 gap-4"><Field label="Current weight (lb)" {...num("startWeight")} /><Field label="Goal weight (lb)" {...num("targetWeight")} /><Field label="Height (inches)" {...num("heightIn")} /><Field label="Resting heart rate" {...num("restingHr")} /><Field label="Usual sleep (hours)" {...num("sleepHours")} /><Field label="Running miles per week" {...num("weeklyMiles")} /></div><Area label="Injuries or limitations" {...txt("injuries")} placeholder="Leave blank if none" /><Check on={!!p.medicalClearance} onChange={(v) => set({ medicalClearance: v })} label="A clinician has cleared me for hard exercise" detail="If you have heart, lung or joint symptoms, or have been inactive, get cleared before any maximum test." /></>}
        {step === 2 && <><div><div className="lab">Training days (one full rest day is always kept)</div><div className="grid grid-cols-7 gap-1.5">{DAYS.map((d, i) => <button type="button" key={d} aria-pressed={p.trainDays.includes(i)} className={"btn sm !px-0 " + (p.trainDays.includes(i) ? "on" : "")} onClick={() => set({ trainDays: p.trainDays.includes(i) ? p.trainDays.filter((x) => x !== i) : [...p.trainDays, i].sort() })}>{d}</button>)}</div></div><div className="grid grid-cols-2 gap-4"><Field label="Workout time" type="time" {...txt("workoutTime")} /><Pick label="Session length" value={p.sessionMin} onChange={(e) => set({ sessionMin: Number(e.target.value) })} options={[["20", "20 min"], ["30", "30 min"], ["45", "45 min"], ["60", "60 min"], ["75", "75 min"]]} /></div><div><div className="lab">Training experience</div><Seg label="Training experience" value={p.experience ?? "some"} onChange={(v) => set({ experience: v })} options={[["new", "New or returning"], ["some", "On and off"], ["regular", "Regular"]]} /></div><div><div className="lab">Equipment you can really use</div>{EQUIP.map(([id, l]) => <Check key={id} on={p.equipment.includes(id)} onChange={(v) => set({ equipment: v ? [...p.equipment, id] : p.equipment.filter((x) => x !== id) })} label={l} />)}</div><Field label="Cycling experience" {...txt("bikeExperience")} /></>}
        {step === 3 && <><p className="muted">Only enter results you have done recently. Do not test today to fill this in. SENTINEL spreads the missing tests over two weeks.</p><div className="grid gap-4 sm:grid-cols-2">{TESTS.map(([e, l]) => <Field key={e} label={l} value={t[e] ?? ""} onChange={(x) => setT({ ...t, [e]: x.target.value })} placeholder="Unknown" inputMode={EVENTS[e].unit === "reps" ? "numeric" : "text"} />)}</div><div><div className="lab">Swimming ability</div><Seg label="Swimming ability" value={p.swimAbility ?? "basic"} onChange={(v) => set({ swimAbility: v })} options={[["none", "Cannot swim"], ["basic", "Basic"], ["confident", "Confident"]]} /></div><Check on={!!p.poolAccess} onChange={(v) => set({ poolAccess: v })} label="I have a pool with a lifeguard or capable adult present" /><Field label="Agility course experience" {...txt("agilityExperience")} placeholder="None" /></>}
        {step === 4 && <><Field label="Internal training target" type="date" {...txt("trainingTarget")} hint="Your own planning date, not an official exam date. Enter the confirmed date later in Settings." /><Check on={p.ramadanOn} onChange={(v) => set({ ramadanOn: v })} label="Turn on Ramadan training mode" detail="Volume drops and hard sessions move next to a meal. Rest and worship never count as misses." />{p.ramadanOn && <><div className="grid grid-cols-2 gap-4"><Field label="First fast (expected)" type="date" {...txt("ramadanStart")} /><Field label="Last fast (expected)" type="date" {...txt("ramadanEnd")} /></div><p className="small muted">Dates depend on moon sighting. Adjust them when your masjid confirms.</p></>}<div><div className="lab">Track daily (optional)</div><div className="flex flex-wrap gap-2">{TRACKERS.map((x) => <button type="button" key={x} aria-pressed={p.trackers.includes(x)} className={"btn sm " + (p.trackers.includes(x) ? "on" : "")} onClick={() => set({ trackers: p.trackers.includes(x) ? p.trackers.filter((y) => y !== x) : [...p.trackers, x] })}>{x}</button>)}</div></div></>}
        {err && <p role="alert" className="alertx">{err}</p>}
      </div>
      <div className="mt-5 flex gap-3">{step > 0 && <button className="btn" onClick={() => setStep(step - 1)}>Back</button>}<button className="btn go flex-1" onClick={next}>{step === 4 ? "Start the program" : "Continue"}</button></div>
    </main>
  );
}
