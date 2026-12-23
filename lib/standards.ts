/**
 * Official applicant ENTRY standards. Every number was read from the linked
 * agency page on VERIFIED. Nothing here is an academy graduation standard.
 */
export const VERIFIED = "2026-12-21";
export type EventId = "pullups" | "sprint300" | "pushupsMax" | "pushups1" | "situps1" | "run15" | "agility" | "swim25" | "plank" | "mile";
export const EVENTS: Record<EventId, { name: string; unit: "time" | "reps" | "pass"; better: "low" | "high"; tenths?: boolean }> = {
  run15: { name: "1.5-mile run", unit: "time", better: "low" },
  agility: { name: "POST agility course", unit: "time", better: "low", tenths: true },
  swim25: { name: "25 m clothed swim", unit: "pass", better: "high" },
  pushups1: { name: "Push-ups, 1 minute", unit: "reps", better: "high" },
  situps1: { name: "Sit-ups, 1 minute", unit: "reps", better: "high" },
  pullups: { name: "Pull-ups", unit: "reps", better: "high" },
  sprint300: { name: "300 m sprint", unit: "time", better: "low", tenths: true },
  pushupsMax: { name: "Push-ups, untimed", unit: "reps", better: "high" },
  plank: { name: "Plank", unit: "time", better: "high" },
  mile: { name: "1-mile run", unit: "time", better: "low" },
};
export type Sex = "male" | "female";
export type AgencyId = "gadnr" | "usms" | "atf" | "fbi" | "delta";
/** Tracks with no published entry test. The app must never show a pass mark for these. */
export const NO_PUBLISHED_TEST: AgencyId[] = ["delta"];

export interface Std { event: EventId; min: number; strict?: boolean; technique: string }
export interface Protocol {
  title: string; url: string; order: EventId[]; rest: string; notes: string[]; disqualifiers: string[]; conflicts?: string[];
  competitive: string;
}

/** 1.5-mile seconds, push-ups, sit-ups by age bracket. USMS PEB and ATF PTT publish the same minimums. */
const PEB: Record<Sex, [number, number, number, number, number][]> = {
  // [ageFrom, ageTo, run seconds, push-ups, sit-ups]
  male: [[20, 29, 738, 33, 40], [30, 39, 771, 27, 36], [40, 49, 833, 21, 31], [50, 59, 895, 15, 26]],
  female: [[20, 29, 895, 16, 35], [30, 39, 926, 14, 27], [40, 49, 987, 11, 22], [50, 59, 1044, 7, 17]],
};
const T = {
  pushAtf: "Hands just outside shoulder line, body straight. Lower until your sternum touches a 4-inch foam block, then lock the elbows. You may rest only in the up position.",
  sitAtf: "Knees near 90°, heels down, ankles held, fingers interlocked behind the neck. Rise until your face breaks vertical, lower until the shoulder blades touch.",
};
export function bracket(agency: "usms" | "atf", sex: Sex, age: number): string | null {
  if (agency === "atf") return age < 21 ? null : age <= 29 ? "21–29" : age <= 39 ? "30–39" : "40+ (published as “Age 40”)";
  const b = PEB[sex].find(([a, z]) => age >= a && age <= z);
  return b ? `${b[0]}–${b[1]}` : null;
}
export function standards(agency: AgencyId, sex: Sex, age: number): Std[] | null {
  if (NO_PUBLISHED_TEST.includes(agency)) return null;
  if (agency === "gadnr") return [
    { event: "agility", min: 127, strict: true, technique: "Nine tasks over 870 ft: run, low hurdle, stairs, low crawl, broad jump, 4-ft chain-link fence, window climb, 150-lb drag, change of direction. Clock starts on your movement." },
    { event: "run15", min: 960, strict: true, technique: "Track run. Finish in LESS than 16:00, so 16:00 flat does not pass." },
    { event: "swim25", min: 1, technique: "25 meters in a T-shirt and swimsuit. No time limit is published." },
  ];
  if (agency === "usms" || agency === "atf") {
    const a = agency === "atf" ? Math.min(age, 40) : age;
    const row = agency === "atf" && age < 21 ? undefined : PEB[sex].find(([x, z]) => a >= x && a <= z);
    if (!row) return null;
    const push: Std = { event: "pushups1", min: row[3], technique: agency === "atf" ? T.pushAtf : "Technique detail is not on the standards page. Train the ATF form: chest to a 4-inch block, full lockout." };
    const sit: Std = { event: "situps1", min: row[4], technique: agency === "atf" ? T.sitAtf : "Technique detail is not on the standards page. Train the ATF form: ankles held, fingers behind neck." };
    const run: Std = { event: "run15", min: row[2], technique: "Run 1.5 miles as fast as you can sustain." };
    return agency === "atf" ? [sit, push, run] : [run, push, sit];
  }
  return [
    { event: "pullups", min: sex === "male" ? 2 : 1, technique: "Dead hang, palms away. Chin clears the bar, then full arm extension. Continuous motion." },
    { event: "sprint300", min: sex === "male" ? 52.4 : 64.9, technique: "Standing start." },
    { event: "pushupsMax", min: sex === "male" ? 30 : 14, technique: "Untimed, continuous. Hands 1–2 hand-widths outside the chest, elbows at 45°, upper arms parallel to the floor, feet no more than 3 inches apart. The test ends when you stop moving." },
    { event: "run15", min: sex === "male" ? 744 : 839, technique: "Six laps. Walking disqualifies the event and scores −2." },
  ];
}
export function meets(s: Std, v: number): boolean {
  if (EVENTS[s.event].better === "high") return v >= s.min;
  return s.strict ? v < s.min : v <= s.min;
}

// ---------------------------------------------------------------- FBI points
type Table = [limit: number, points: number][];
/** Time tables: best bound first, "this time or faster". Rep tables: "this many or more". */
const FBI: Record<"pullups" | "sprint300" | "pushupsMax" | "run15", Record<Sex, { t: Table; floor: number }>> = {
  pullups: {
    male: { t: [[20, 10], [18, 9], [16, 8], [14, 7], [12, 6], [10, 5], [8, 4], [6, 3], [4, 2], [2, 1]], floor: 0 },
    female: { t: [[10, 10], [9, 9], [8, 8], [7, 7], [6, 6], [5, 5], [4, 4], [3, 3], [2, 2], [1, 1]], floor: 0 },
  },
  sprint300: {
    male: { t: [[40.9, 10], [41.9, 9], [42.9, 8], [43.9, 7], [44.9, 6], [46.0, 5], [47.9, 4], [49.4, 3], [51.0, 2], [52.4, 1], [55.0, 0]], floor: -2 },
    female: { t: [[49.9, 10], [50.9, 9], [51.9, 8], [52.9, 7], [53.9, 6], [55.9, 5], [57.4, 4], [59.9, 3], [62.4, 2], [64.9, 1], [67.4, 0]], floor: -2 },
  },
  pushupsMax: {
    male: { t: [[71, 10], [65, 9], [61, 8], [57, 7], [54, 6], [50, 5], [44, 4], [40, 3], [33, 2], [30, 1], [20, 0]], floor: -2 },
    female: { t: [[45, 10], [42, 9], [39, 8], [36, 7], [33, 6], [30, 5], [27, 4], [22, 3], [19, 2], [14, 1], [5, 0]], floor: -2 },
  },
  run15: {
    male: { t: [[539, 10], [559, 9], [574, 8], [594, 7], [614, 6], [634, 5], [669, 4], [694, 3], [734, 2], [744, 1], [809, 0]], floor: -2 },
    female: { t: [[634, 10], [644, 9], [665, 8], [674, 7], [694, 6], [716, 5], [749, 4], [779, 3], [814, 2], [839, 1], [899, 0]], floor: -2 },
  },
};
export type FbiEvent = keyof typeof FBI;
export const FBI_EVENTS: FbiEvent[] = ["pullups", "sprint300", "pushupsMax", "run15"];
/** Between-row times (e.g. 52.45 s) round UP to the slower published value. */
export function fbiPoints(e: FbiEvent, sex: Sex, v: number): number {
  const { t, floor } = FBI[e][sex];
  if (EVENTS[e].better === "high") return t.find(([n]) => v >= n)?.[1] ?? floor;
  const x = e === "sprint300" ? Math.ceil(v * 10 - 1e-6) / 10 : Math.ceil(v - 1e-6);
  return t.find(([n]) => x <= n)?.[1] ?? floor;
}
export function fbiNext(e: FbiEvent, sex: Sex, v: number): { points: number; need: number } | null {
  const p = fbiPoints(e, sex, v);
  const up = [...FBI[e][sex].t].reverse().find(([, q]) => q > p);
  return up ? { points: up[1], need: up[0] } : null;
}
export function fbiScore(sex: Sex, r: Partial<Record<FbiEvent, number>>) {
  const per = FBI_EVENTS.map((e) => ({ event: e, points: r[e] === undefined ? null : fbiPoints(e, sex, r[e]!) }));
  const complete = per.every((p) => p.points !== null);
  const total = per.reduce((a, p) => a + (p.points ?? 0), 0);
  const failedEvents = per.filter((p) => p.points !== null && p.points < 1).map((p) => p.event);
  return { per, total, complete, failedEvents, pass: complete && total >= 10 && failedEvents.length === 0 };
}

export const PROTOCOL: Record<AgencyId, Protocol> = {
  gadnr: {
    title: "DNR physical agility test", url: "https://gadnrle.org/selection-process", order: ["agility", "run15", "swim25"],
    rest: "No rest interval is published. Unverified: ask your recruiter.",
    notes: ["DNR says “less than 2:07” for the course. The Georgia Public Safety Training Center states the same limit as 2:06.", "The course is run indoors on a half-court layout. Running shoes required."],
    disqualifiers: ["Missing any one of the three events.", "GPSTC course rules allow one run per testing date. Whether DNR applies the same retest rule is unverified."],
    competitive: "No competitive standard is published. The panel interview is where DNR ranks applicants.",
  },
  usms: {
    title: "Physical Efficiency Battery (PEB)", url: "https://www.usmarshals.gov/careers/deputy-us-marshals/fitness-standards", order: ["run15", "pushups1", "situps1"],
    rest: "No rest interval is published on the standards page.",
    notes: ["The three events above are the core tests. The page also lists sit-and-reach minimums (men 30–39: 16.5 in), but not as a core event.", "Standards depend on your age and gender on test day."],
    disqualifiers: ["You get ONE chance to pass the fitness screening, per the USMS hiring page.", "Missing the minimum in any core event."],
    competitive: "The applicant page publishes only the minimum row.",
  },
  atf: {
    title: "Physical Task Test (PTT)", url: "https://www.atf.gov/careers/pre-employment-physical-task-test", order: ["situps1", "pushups1", "run15"],
    rest: "Minimal rest between events. One attempt per event.",
    notes: ["You pay for your own travel to the test site.", "You must sign the Physical Waiver and Score Sheet before starting."],
    disqualifiers: ["Missing any one minimum removes you from the hiring process.", "Not showing up for a scheduled PTT may remove you."],
    conflicts: ["ATF’s PTT page says no additional attempts are offered. Its “Becoming a Special Agent” page says retesting is allowed at any time. Treat the first attempt as the only one until a recruiter confirms."],
    competitive: "No competitive standard is published.",
  },
  fbi: {
    title: "Special Agent Physical Fitness Test (PFT)", url: "https://www.fbijobs.gov/special-agents/physical-requirements", order: ["pullups", "sprint300", "pushupsMax", "run15"],
    rest: "Limited rest between events. The exact interval is not on the page.",
    notes: ["You need at least 1 point in each event AND at least 10 points total.", "All ones scores only 4, so the event minimums alone do not pass.", "You have three opportunities to pass after the informational session (Meet and Greet)."],
    disqualifiers: ["Any event scored 0 or below.", "Walking during the 1.5-mile run (scores −2)."],
    competitive: "The points table is the published scale: 10 points passes, 40 is the maximum.",
  },
  delta: {
    title: "Fitness for this track", url: "https://www.army.mil/aft/", order: [],
    rest: "",
    notes: [
      "The Army’s test of record is the Army Fitness Test: 3-rep max deadlift, hand-release push-ups, sprint-drag-carry, plank and 2-mile run.",
      "Combat specialties need 350 points in total and at least 60 in each event. That is the floor for serving Soldiers, not a selection standard.",
      "Special Forces Assessment and Selection runs 24 days. The Army publishes no pass marks for it.",
      "Reported, not official: Delta selection lasts about a month and is built on timed land navigation with a rucksack, ending in a march of about 40 miles over mountains.",
      "Rucking is hard on feet, knees and back. Build it slowly, and get medical clearance first.",
    ],
    disqualifiers: ["Unpublished. Guides that list exact Delta pass marks cannot be checked, so none are shown here."],
    competitive: "None is published.",
  },
};
/** The value that earns `points` in one FBI event. Three each gives 12, a small margin over 10. */
export const fbiValue = (e: FbiEvent, sex: Sex, points: number) => FBI[e][sex].t.find(([, p]) => p === points)![0];
/** Personal target = official minimum plus the owner's chosen buffer. Never shown as official. */
export function target(s: Std, bufferPct: number): number {
  const e = EVENTS[s.event];
  if (e.unit === "pass") return s.min;
  return e.better === "low" ? Math.floor(s.min * (1 - bufferPct / 100)) : Math.ceil(s.min * (1 + bufferPct / 100));
}
export const show = (e: EventId, v: number) => EVENTS[e].unit === "time" ? clockLocal(v, EVENTS[e].tenths) : EVENTS[e].unit === "pass" ? (v ? "Completed" : "Not yet") : String(v);
function clockLocal(sec: number, tenths?: boolean) {
  if (tenths && sec < 59.95) return `${sec.toFixed(1)} s`;
  const t = tenths ? Math.round(sec * 10) / 10 : Math.round(sec), m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${tenths && !Number.isInteger(t) ? s.toFixed(1).padStart(4, "0") : String(s).padStart(2, "0")}`;
}
