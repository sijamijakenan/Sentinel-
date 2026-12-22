/**
 * Deterministic training engine. Same inputs always give the same plan.
 * Progress is earned: the working level rises only after completed weeks, so a
 * missed week repeats and is never stacked or doubled.
 */
import { addDays, clock, diffDays, dow, weekStart } from "./dates";
import type { Checkin, Item, Override, Perf, Profile, Workout, WorkoutLog } from "./types";
import type { EventId } from "./standards";

export const PHASES = ["", "Foundation", "Strength and endurance", "Agency-specific preparation", "Mock assessment", "Peak and taper", "Maintenance and academy preparation"];
export interface PhaseSpan { phase: number; start: string; end: string }
/** Works backward from the target: 9-day taper, 7-day mock week, rest split 40/35/25. */
export function phasePlan(start: string, target: string): PhaseSpan[] {
  const total = diffDays(start, target);
  if (total <= 0) return [{ phase: 6, start, end: "9999-12-31" }];
  const taper = Math.min(9, total), mock = Math.min(7, total - taper), build = total - taper - mock;
  const a = Math.round(build * 0.4), b = Math.round(build * 0.35), c = build - a - b;
  const out: PhaseSpan[] = [];
  let d = start;
  [a, b, c, mock, taper].forEach((n, i) => { if (n > 0) { out.push({ phase: i + 1, start: d, end: addDays(d, n - 1) }); d = addDays(d, n); } });
  out[out.length - 1].end = target;
  out.push({ phase: 6, start: addDays(target, 1), end: "9999-12-31" });
  return out;
}
export const phaseOn = (d: string, start: string, target: string) => {
  const p = phasePlan(start, target);
  return p.find((x) => d >= x.start && d <= x.end)?.phase ?? (d < start ? 1 : 6);
};
export const best = (perf: Perf[], e: EventId): Perf | undefined => perf.filter((p) => p.event === e).sort((a, b) => (e === "plank" || e.startsWith("push") || e === "situps1" || e === "pullups" || e === "swim25" ? b.value - a.value : a.value - b.value))[0];
export const latest = (perf: Perf[], e: EventId): Perf | undefined => perf.filter((p) => p.event === e).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))[0];

/** One level per past week with at least 60% of planned sessions done. Capped at 12. */
export function earnedLevel(p: Profile, logs: WorkoutLog[], today: string): number {
  if (!p.programStart) return 0;
  const need = Math.max(1, Math.ceil(p.trainDays.length * 0.6));
  let lvl = 0;
  for (let w = weekStart(p.programStart); addDays(w, 6) < today; w = addDays(w, 7)) {
    const n = new Set(logs.filter((l) => l.day >= w && l.day <= addDays(w, 6) && l.completion >= 0.5).map((l) => l.day)).size;
    if (n >= need) lvl++;
  }
  return Math.min(12, lvl);
}
export interface Readout { state: "go" | "reduce" | "stop"; why: string[] }
export function recoveryState(c: Checkin | undefined, logs: WorkoutLog[], today: string): Readout {
  const why: string[] = [];
  let state: Readout["state"] = "go";
  if (c?.ill) { state = "stop"; why.push("You logged illness."); }
  if (c?.pain?.trim()) { state = "stop"; why.push(`You logged pain: ${c.pain.trim()}.`); }
  if (state === "stop") return { state, why };
  if (c?.sleep !== undefined && c.sleep < 5.5) why.push(`Sleep was ${c.sleep} h.`);
  if (c?.soreness !== undefined && c.soreness >= 4) why.push("Soreness is 4 or 5 out of 5.");
  if (c?.energy !== undefined && c.energy <= 2) why.push("Energy is 2 or lower out of 5.");
  const recent = logs.filter((l) => l.day >= addDays(today, -3) && l.day < today && l.rpe).map((l) => l.rpe!);
  if (recent.length >= 2 && recent.reduce((a, b) => a + b, 0) / recent.length >= 8.5) why.push("Average effort over the last 3 days is 8.5 or higher.");
  return { state: why.length ? "reduce" : "go", why };
}
export const inRamadan = (p: Profile, d: string) => p.ramadanOn && d >= p.ramadanStart && d <= p.ramadanEnd;

type Kind = "run" | "quality" | "push" | "pull" | "agility" | "bike" | "long" | "swim";
/** Session priority by number of training days. Alternates hard and easy. */
function weekKinds(n: number, phase: number, p: Profile): Kind[] {
  const swim: Kind = p.poolAccess ? "swim" : "bike";
  const base: Record<number, Kind[]> = {
    1: ["agility"], 2: ["quality", "push"], 3: ["push", "quality", "long"], 4: ["push", "quality", "pull", "long"],
    5: ["push", "quality", swim, "pull", "long"], 6: ["push", "quality", swim, "pull", "agility", "long"], 7: ["push", "quality", swim, "pull", "agility", "long"],
  };
  const k = [...(base[Math.min(7, Math.max(1, n))])];
  if (phase === 3 && n <= 5) k[k.indexOf("pull") >= 0 ? k.indexOf("pull") : 0] = "agility";
  if (phase === 1) return k.map((x) => (x === "quality" ? "run" : x));
  return k;
}
const has = (p: Profile, e: string) => p.equipment.includes(e);
const WARM = {
  run: ["5 min brisk walk into easy jog", "Leg swings, 10 each way per leg", "Ankle circles and calf raises, 15", "Walking lunges, 10 per leg", "2 relaxed 15-second strides"],
  gym: ["3 min easy bike or marching in place", "Arm circles, 15 each way", "Hip hinges, 12", "Bodyweight squats, 12", "Inchworms, 5"],
  bike: ["5 min easy spin, damper 3–5", "3 x 10-second leg-speed pickups"],
  easy: ["2 min of slow nasal breathing"],
};
const COOL = ["5 min easy walk", "Calf stretch, 45 s per side", "Hip flexor stretch, 45 s per side", "Hamstring stretch, 45 s per side", "Chest doorway stretch, 45 s"];
const mile = (sec15: number, add: number) => clock(sec15 / 1.5 + add) + "/mi";

export interface Inputs { profile: Profile; perf: Perf[]; logs: WorkoutLog[]; checkin?: Checkin; override?: Override; today: string }
export function weekLayout(p: Profile, date: string): { date: string; kind: Kind | "rest" }[] {
  const ph = p.programStart ? phaseOn(date, p.programStart, p.confirmedExam || p.trainingTarget) : 1;
  const w = weekStart(date), days = Array.from({ length: 7 }, (_, i) => addDays(w, i));
  const on = days.filter((d) => p.trainDays.includes(dow(d))).slice(0, 6); // always at least one full rest day
  const kinds = weekKinds(on.length, ph, p);
  return days.map((d) => ({ date: d, kind: on.includes(d) ? kinds[on.indexOf(d) % kinds.length] : "rest" }));
}
const set = (name: string, sets: number, reps: number, restSec: number, how: string, sub: string): Item => ({ name, kind: "reps", sets, reps, restSec, how, sub });
const hold = (name: string, sets: number, sec: number, restSec: number, how: string, sub: string): Item => ({ name, kind: "hold", sets, sec, restSec, how, sub });

export function buildWorkout(date: string, inp: Inputs): Workout {
  const { profile: p, perf, logs, checkin, override, today } = inp;
  const exam = p.confirmedExam || p.trainingTarget;
  const phase = p.programStart ? phaseOn(date, p.programStart, exam) : 1;
  const lvl = earnedLevel(p, logs, today);
  const layout = weekLayout(p, date).find((x) => x.date === date)!;
  const run = latest(perf, "run15")?.value ?? (latest(perf, "mile") ? latest(perf, "mile")!.value * 1.55 : undefined);
  const push1 = latest(perf, "pushups1")?.value ?? latest(perf, "pushupsMax")?.value;
  const sit1 = latest(perf, "situps1")?.value, pull = latest(perf, "pullups")?.value, plank = latest(perf, "plank")?.value;
  const mode = override?.mode ?? "planned";
  const rec = date === today ? recoveryState(checkin, logs, today) : { state: "go" as const, why: [] };
  const ram = inRamadan(p, date), taper = phase === 5, notes: string[] = [];
  const w = (o: Partial<Workout> & Pick<Workout, "kind" | "title" | "purpose">): Workout => ({ id: `${date}:${mode}`, date, agencies: ["all"], phase, warmup: [], items: [], cooldown: COOL, minutes: 0, difficulty: 3, notes, ...o });
  const finish = (x: Workout, adjusted?: string): Workout => {
    let cap = p.sessionMin;
    if (mode === "short" || mode === "family") cap = Math.min(cap, 20);
    let cut = false;
    if (rec.state === "reduce" || mode === "fatigue" || ram || taper || (phase === 4 && x.kind !== "mock")) {
      x.items = x.items.map((i) => ({ ...i, sets: i.sets > 1 ? Math.max(1, Math.ceil(i.sets * 0.6)) : i.sets, sec: i.kind === "steady" && i.sec ? Math.round((i.sec * 0.7) / 60) * 60 : i.sec, meters: i.kind === "distance" && i.meters && i.sets === 1 ? Math.round((i.meters * 0.7) / 100) * 100 : i.meters }));
      x.difficulty = Math.max(1, x.difficulty - 1); cut = true;
    }
    const over = 10; // warm-up plus cooldown floor in minutes
    while (estimate(x) > Math.max(cap, 15) && x.items.length > 1) x.items.pop();
    if (estimate(x) > cap) x.items = x.items.map((i) => ({ ...i, sets: i.sets > 1 ? Math.max(1, Math.floor(i.sets * 0.6)) : 1, sec: i.kind === "steady" ? Math.max(300, (cap - over) * 60) : i.sec }));
    if (cap <= 20) { x.warmup = x.warmup.slice(0, 2); x.cooldown = x.cooldown.slice(0, 2); }
    if (ram) notes.push("Ramadan mode: volume is cut about 40%. While fasting, do hard efforts only within the hour before iftar or after you have eaten and rehydrated. Stop if dizzy. Moving a session is not a miss.");
    if (taper && cut) notes.push("Taper: keep the speed, cut the volume. Arrive fresh.");
    if (rec.state === "reduce" && rec.why.length) notes.push("Reduced today. " + rec.why.join(" "));
    if (p.injuries?.trim()) notes.push(`Logged limitation: ${p.injuries.trim()}. Skip or substitute anything that aggravates it.`);
    x.minutes = estimate(x); x.adjusted = adjusted;
    return x;
  };
  const rest = (why: string): Workout => w({ kind: "rest", title: "Recovery day", purpose: why, difficulty: 1, minutes: 12, warmup: WARM.easy, cooldown: [], items: [
    hold("Hip and ankle mobility", 2, 60, 15, "90/90 hip switches, then knee-over-toe ankle rocks. Slow and pain-free.", "Easy 10-minute walk"),
    hold("Upper-back opener", 2, 45, 15, "Thread the needle, one side per set.", "Child’s pose"),
  ] });
  const swimNote = "Swim only with a lifeguard or a capable adult watching, in water where you can stand. No breath-holding or underwater distance work, ever.";
  const bikeSteady = (min: number, title = "Concept2 aerobic ride", purpose = "Build the aerobic base with no running impact."): Workout => w({ kind: "bike", title, purpose, warmup: WARM.bike, difficulty: 2, items: [{ name: "Steady BikeErg", kind: "steady", sets: 1, sec: min * 60, restSec: 0, pace: "Conversational, 80–90 rpm, effort 4–5 of 10", how: "Damper 3–5. Hold an even pace. You should be able to speak in full sentences.", sub: has(p, "bike") ? "Brisk incline walk for the same time" : "Brisk walk for the same time" }], cooldown: COOL.slice(0, 4) });
  const steady = Math.min(45, 20 + lvl * 2);

  if (rec.state === "stop") return finish(rest(rec.why.join(" ") + " No training today. If pain is sharp, worsening, or comes with chest pain, fainting or breathlessness, stop and get medical care."), "stop");
  if (mode === "rest" || (layout.kind === "rest" && mode === "planned")) return finish(rest("Planned rest. Adaptation happens here. Do the mobility, review missed questions."));
  if (date === exam) return finish(rest("Test day. Warm up the way you practiced. No extra training."));
  if (date === addDays(exam, -1)) return finish(rest("Day before the test. Light mobility, lay out your gear, sleep."));
  if (mode === "sore") return finish(bikeSteady(20, "Easy spin for soreness", "Blood flow without impact."), mode);

  let kind = layout.kind === "rest" ? "bike" : layout.kind;
  const why: Record<string, string> = { weather: "Moved indoors for weather.", travel: "Travel version, no equipment.", nogym: "Bodyweight only.", short: "Short on time, highest-value work only.", family: "Family first. Twenty minutes counts.", fatigue: "Reduced for fatigue." };
  if (mode === "weather" && ["run", "quality", "long", "agility"].includes(kind)) {
    const x = kind === "quality" || kind === "agility"
      ? w({ kind: "bike", title: "Bike intervals", purpose: "Same energy system as today’s run, indoors.", agencies: ["all"], warmup: WARM.bike, difficulty: 4, items: [{ name: "Hard BikeErg", kind: "interval", sets: Math.min(8, 4 + Math.floor(lvl / 2)), sec: 120, restSec: 120, pace: "Effort 8 of 10", how: "Drive hard but even. The last rep should match the first.", sub: "Stair climbs or high-knee march, 60 s" }] })
      : bikeSteady(steady);
    return finish(x, why.weather);
  }
  if ((mode === "travel" || mode === "nogym") && (kind === "bike" || kind === "swim")) kind = mode === "travel" ? "run" : kind;

  // Mock week: one full rehearsal in official order, everything else easy.
  if (phase === 4) {
    const days = weekLayout(p, date).filter((d) => d.kind !== "rest" && phaseOn(d.date, p.programStart!, exam) === 4);
    const span = phasePlan(p.programStart!, exam).find((s) => s.phase === 4)!;
    const first = Array.from({ length: 7 }, (_, i) => addDays(span.start, i + 1)).find((d) => d <= span.end && p.trainDays.includes(dow(d)) && weekLayout(p, d).find((x) => x.date === d)!.kind !== "rest");
    if (date === first && days.length) {
      if (!p.poolAccess) notes.push("Swim is not in this rehearsal because no pool is on file. Arrange a supervised pool session before test day.");
      return finish(w({ kind: "mock", title: "Game Warden mock assessment", purpose: "Rehearse the DNR events in order and record honest numbers. This is practice, not an official result.", agencies: ["gadnr"], warmup: WARM.run, difficulty: 5, items: [
        { name: "Agility course simulation", kind: "test", test: "agility", sets: 1, restSec: 600, how: "Lay out 870 ft of running with a low hurdle, stairs, 10-ft crawl, broad jump, 4-ft barrier, step-through and a drag. Log it as a time only if your layout has all nine tasks.", sub: "Shuttle run 6 x 25 yd plus 5 burpees, logged as training" },
        { name: "1.5-mile timed run", kind: "test", test: "run15", sets: 1, restSec: 300, how: "Six laps of a standard track. Even splits, then empty the tank on lap six.", sub: "Flat measured 1.5-mile route" },
      ] }));
    }
  }

  if (kind === "swim") {
    notes.push(swimNote);
    const conf = p.swimAbility === "confident";
    return finish(w({ kind: "swim", title: "Supervised swim skills", purpose: "Own the 25 m clothed swim so it costs you nothing on test day.", agencies: ["gadnr"], warmup: ["Tell the lifeguard what you are practicing", "5 min easy movement in shallow water"], cooldown: ["5 min easy floating or walking in shallow water", "Shoulder and chest stretch"], difficulty: 3, items: conf ? [
      { name: "Easy 25 m swims", kind: "distance", sets: Math.min(10, 4 + Math.floor(lvl / 2)), meters: 25, restSec: 45, how: "Any stroke. Long, relaxed, breathing every stroke cycle.", sub: "Kickboard 25 m", supervised: true },
      { name: "25 m in T-shirt and swimsuit", kind: "distance", sets: 2, meters: 25, restSec: 120, how: "Wear what the test requires. Expect drag at the shoulders, so shorten the stroke and keep moving.", sub: "12 m clothed, stand, repeat", supervised: true },
    ] : [
      { name: "Shallow-water float and glide", kind: "hold", sets: 5, sec: 20, restSec: 40, how: "Face-up float, then push off the wall and glide to standing. Stay where you can stand.", sub: "Adult swim lesson, which is the best use of this slot", supervised: true },
      { name: "Kickboard lengths", kind: "distance", sets: 4, meters: 12, restSec: 60, how: "Kick from the hips, face up between breaths. Stand whenever you want.", sub: "Wall kicks, 20 s", supervised: true },
    ] }), why[mode]);
  }
  if (kind === "bike") return finish(has(p, "bike") ? bikeSteady(steady) : w({ kind: "run", title: "Brisk walk", purpose: "Low-impact aerobic base.", warmup: WARM.easy, difficulty: 2, items: [{ name: "Brisk walk", kind: "steady", sets: 1, sec: steady * 60, restSec: 0, pace: "Effort 4 of 10", how: "Tall posture, quick steps.", sub: "Easy stair climbing" }] }), why[mode]);

  if (kind === "run" || kind === "long") {
    const beginner = !run || run > 960 || p.experience === "new";
    const weekly = logs.filter((l) => l.day >= addDays(today, -7)).reduce((a, l) => a + (l.miles ?? 0), 0);
    const base = Math.max(1, Math.min(kind === "long" ? 5 : 3.5, (kind === "long" ? 1.5 : 1.25) + lvl * 0.25, Math.max(1.5, (p.weeklyMiles ?? 3) * 0.5 + weekly * 0.1 + lvl * 0.25)));
    if (beginner) {
      const jog = Math.min(300, 60 + lvl * 30), walk = Math.max(45, 90 - lvl * 5), reps = Math.max(4, Math.round((kind === "long" ? 1500 : 1200) / (jog + walk)));
      return finish(w({ kind: "run", title: kind === "long" ? "Long run-walk" : "Run-walk base", purpose: "Build running volume your joints can absorb. The 1.5-mile run decides three of your four agencies’ tests plus DNR’s.", warmup: WARM.run, difficulty: 2, items: [{ name: "Easy jog", kind: "interval", sets: reps, sec: jog, restSec: walk, pace: run ? mile(run, 90) + " or slower" : "Slow enough to talk", how: "Short quick steps, land under your hips, walk the recovery briskly.", sub: "BikeErg at the same effort and times" }] }), why[mode]);
    }
    return finish(w({ kind: "run", title: kind === "long" ? "Long easy run" : "Easy run", purpose: "Aerobic base. Easy miles make the test pace feel slower.", warmup: WARM.run, difficulty: kind === "long" ? 3 : 2, items: [{ name: "Easy run", kind: "distance", sets: 1, meters: Math.round((base * 1609) / 100) * 100, restSec: 0, pace: mile(run!, 75) + " to " + mile(run!, 120), how: "Talk in full sentences the whole way. If you cannot, slow down.", sub: "BikeErg steady ride, 3 minutes per half mile" }] }), why[mode]);
  }
  if (kind === "quality") {
    const reps = Math.min(8, 4 + Math.floor(lvl / 2));
    const goal = run ? run / 6 - (phase >= 3 ? 2 : 0) : undefined; // per 400 m, from demonstrated fitness
    if (phase === 3 && lvl % 2 === 1) return finish(w({ kind: "run", title: "Test-pace 800s", purpose: "Teach your legs the exact pace you need for 1.5 miles.", warmup: WARM.run, difficulty: 4, items: [{ name: "800 m repeat", kind: "distance", sets: Math.min(4, 2 + Math.floor(lvl / 4)), meters: 800, restSec: 180, pace: goal ? clock(goal * 2) + " each" : "Effort 7 of 10", how: "Even laps. Finish knowing you had one more.", sub: "BikeErg 3 min hard, 3 min easy" }] }), why[mode]);
    return finish(w({ kind: "run", title: "400 m repeats", purpose: "Raise the pace you can hold for 1.5 miles.", warmup: WARM.run, difficulty: 4, items: [{ name: "400 m repeat", kind: "distance", sets: reps, meters: 400, restSec: 120, pace: goal ? `${clock(goal - 2)}–${clock(goal + 2)} each` : "Effort 7 of 10", how: "One lap. Start controlled. Every rep within 3 seconds of the first.", sub: "BikeErg 2 min hard, 2 min easy" }] }), why[mode]);
  }
  if (kind === "agility") {
    notes.push("Practice at controlled speed first. Land softly and never drag weight with a rounded back.");
    return finish(w({ kind: "agility", title: "POST course skills and sprint", purpose: "Build the pieces of the Georgia POST course plus FBI sprint speed.", agencies: ["gadnr", "fbi"], warmup: [...WARM.run, "High knees and butt kicks, 20 m each"], difficulty: 4, items: [
      { name: "Shuttle with direction change", kind: "distance", sets: Math.min(6, 3 + Math.floor(lvl / 3)), meters: 80, restSec: 75, how: "4 x 20 m. Sink your hips before each turn and push off the outside foot.", sub: "Lateral shuffles, 30 s" },
      { name: "150 m at sprint form", kind: "distance", sets: Math.min(6, 3 + Math.floor(lvl / 3)), meters: 150, restSec: 150, pace: "85–90% effort", how: "Tall posture, elbows at 90°, drive the ground back.", sub: "BikeErg 25 s hard" },
      set("Low crawl", 3, 10, 60, "Ten meters, hips low, opposite arm and knee.", "Bear crawl"),
      set("Step-up and over", 3, 10, 60, "Knee-height box or bench. Place, drive, control the landing. Trains the fence and window.", "Reverse lunge"),
      set(has(p, "sandbag") ? "Sandbag drag" : "Reverse sled-style towel drag", 3, 1, 90, "Drag 15 m moving backward, chest up, hips low, load close. Build gradually toward 150 lb.", "Backward walk against a loaded backpack, or wall sit 40 s"),
    ] }), why[mode]);
  }
  // Strength days. Work sets stay at 50–70% of tested max so form holds.
  const pr = push1 ? Math.max(3, Math.round(push1 * (0.5 + Math.min(0.2, lvl * 0.015)))) : 6 + Math.floor(lvl / 2);
  const st = sit1 ? Math.max(5, Math.round(sit1 * (0.5 + Math.min(0.2, lvl * 0.015)))) : 12 + lvl;
  const sets = phase === 1 ? 3 : 4;
  const incline = push1 !== undefined && push1 < 8;
  const pushI = set(incline ? "Incline push-up" : "Strict push-up", sets + 1, incline ? 8 + Math.floor(lvl / 2) : pr, 90, "Body rigid. Chest to a 4-inch block or fist, full lockout. Stop a set when form breaks.", "Hands on a bench or counter");
  const sitI = set("Sit-up, test form", sets, st, 60, "Fingers behind neck, feet anchored, shoulder blades down each rep.", "Dead bug, 10 per side");
  if (kind === "push") return finish(w({ kind: "strength", title: "Push-up, sit-up and legs", purpose: "Direct work on the two timed tests shared by the Marshals and ATF, plus leg strength for the course.", agencies: ["usms", "atf", "fbi"], warmup: WARM.gym, difficulty: 3, items: [pushI, sitI, set("Split squat", sets, 8 + Math.floor(lvl / 3), 60, "Per leg. Back knee toward the floor, front heel down.", "Chair squat"), hold("Plank", 3, plank ? Math.max(20, Math.round(plank * 0.6)) : 30, 45, "Ribs down, glutes tight, breathe.", "Plank from knees"), set("Calf raise", 3, 15, 45, "Slow lower. Protects shins and Achilles as mileage climbs.", "Seated calf raise")] }), why[mode]);
  const bar = has(p, "pullupbar") && mode !== "travel" && mode !== "nogym";
  const pullI = bar
    ? (pull ?? 0) >= 3 ? set("Strict pull-up", sets + 1, Math.max(1, Math.round(pull! * 0.6)), 120, "Dead hang, palms away, chin over, controlled lower.", "Band-assisted pull-up")
      : set("Negative pull-up", sets, 3 + Math.floor(lvl / 4), 120, "Step to the top. Lower for 3 to 5 seconds to a full hang.", "Band-assisted pull-up or 20-second top hold")
    : set("Table or towel row", sets, 8 + Math.floor(lvl / 2), 90, "Under a sturdy table, or a towel around a solid post. Test the anchor first. Squeeze shoulder blades.", "Backpack bent-over row");
  if (!bar) notes.push("No pull-up bar on file, so this uses rows. The FBI test needs real pull-ups: a $30 doorway bar or a playground covers it.");
  return finish(w({ kind: "strength", title: "Pull, core and posterior chain", purpose: "Pull-up strength for the FBI test, and the grip, back and hips for the fence and drag.", agencies: ["fbi", "gadnr"], warmup: WARM.gym, difficulty: 3, items: [pullI, set("Hip hinge or single-leg deadlift", sets, 8, 75, "Per leg, loaded with a backpack if stable. Flat back.", "Glute bridge, 15"), set("Hand-release push-up", 3, Math.max(4, Math.round(pr * 0.7)), 75, "Chest to floor, lift hands, press.", "Incline push-up"), set("Superman hold and lift", 3, 12, 45, "Slow, squeeze glutes.", "Bird dog, 8 per side"), hold("Side plank", 2, 25 + lvl * 2, 30, "Each side. Hips stacked.", "Side plank from knees")] }), why[mode]);
}
/** Rough minutes: 3 s per rep, holds and intervals at face value, ~6:30/km running. */
export function estimate(x: Workout): number {
  const main = x.items.reduce((a, i) => {
    const each = i.kind === "reps" ? (i.reps ?? 0) * 3.5 * (/Split|single-leg/i.test(i.name) ? 2 : 1) : i.kind === "distance" ? (i.meters ?? 0) * (x.kind === "swim" ? 1.6 : 0.4) : i.kind === "test" ? (i.test === "agility" ? 150 : 900) : (i.sec ?? 0);
    return a + i.sets * each + Math.max(0, i.sets - 1) * i.restSec + 30;
  }, 0);
  return Math.round(main / 60 + x.warmup.length * 1.2 + x.cooldown.length * 0.9);
}
/** Two-week baseline spread so no day holds two maximal running or upper-body tests. */
export const BASELINE: { day: number; events: EventId[]; note: string }[] = [
  { day: 0, events: ["pushups1", "plank"], note: "Easy first day. Stop at form failure." },
  { day: 2, events: ["run15"], note: "Walk whenever you need to. An honest slow time is a good baseline." },
  { day: 4, events: ["situps1", "pullups"], note: "Skip pull-ups if you have no safe bar." },
  { day: 7, events: ["sprint300"], note: "Only after a full warm-up. Build speed over the first 50 m." },
  { day: 9, events: ["swim25"], note: "Supervised pool only. Leave it unknown if you have no safe pool." },
  { day: 11, events: ["pushupsMax"], note: "FBI form, untimed and continuous." },
];
