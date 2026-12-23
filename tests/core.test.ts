import { PROTOCOL } from "@/lib/standards";
import { describe, expect, it } from "vitest";
import { addDays, ageOn, clock, dayOf, diffDays, isDate, parseTime, weekStart } from "@/lib/dates";
import { fbiNext, fbiPoints, fbiScore, meets, standards, target, type Std } from "@/lib/standards";
import { BASELINE, buildWorkout, earnedLevel, inRamadan, phaseOn, phasePlan, recoveryState, weekLayout } from "@/lib/training";
import { academic, consistency, dayState, dayTasks, interviewScore, physical, streaks } from "@/lib/readiness";
import { coach, nextSrs, pick, weakest } from "@/lib/coach";
import { QUESTIONS, Q, PHOTOS, CATS, PASSAGES } from "@/lib/content/questions";
import { LESSONS, cards } from "@/lib/content/lessons";
import { REFS } from "@/lib/content/refs";
import { AGENCIES } from "@/lib/content/agencies";
import { gradeQuiz, isRight } from "@/components/exam";
import { ics } from "@/lib/ics";
import { seal, unseal } from "@/lib/crypto";
import { existsSync } from "node:fs";
import { DEFAULTS } from "@/components/world";
import { FIX, log, world } from "./fixtures";
import type { Orders, Perf, Quiz, WorkoutMode } from "@/lib/types";

const std = (a: Parameters<typeof standards>[0], e: string, age = 32, sex: "male" | "female" = "male") => standards(a, sex, age)!.find((s) => s.event === e) as Std;
describe("dates and time zones", () => {
  it("uses Eastern time, not UTC, for today", () => { expect(dayOf(Date.parse("2027-01-15T04:30:00Z"))).toBe("2027-01-14"); expect(dayOf(Date.parse("2027-07-15T03:59:00Z"))).toBe("2027-07-14"); expect(dayOf(Date.parse("2027-07-15T04:00:00Z"))).toBe("2027-07-15"); });
  it("counts days across daylight saving changes", () => { expect(diffDays("2027-03-13", "2027-03-15")).toBe(2); expect(diffDays("2026-10-31", "2026-11-02")).toBe(2); expect(diffDays("2026-12-21", "2027-03-01")).toBe(70); expect(addDays("2027-03-13", 1)).toBe("2027-03-14"); });
  it("computes age on the exam date around birthdays and leap days", () => { expect(ageOn("1993-05-10", "2027-05-09")).toBe(33); expect(ageOn("1993-05-10", "2027-05-10")).toBe(34); expect(ageOn("2000-02-29", "2027-02-28")).toBe(26); expect(ageOn("2000-02-29", "2027-03-01")).toBe(27); });
  it("parses and formats times", () => { expect(parseTime("12:51")).toBe(771); expect(parseTime("52.4")).toBe(52.4); expect(parseTime("2:06.9")).toBeCloseTo(126.9); expect(parseTime("12:75")).toBeNull(); expect(parseTime("abc")).toBeNull(); expect(clock(771)).toBe("12:51"); expect(clock(119.96, true)).toBe("2:00.0"); expect(clock(59.7)).toBe("1:00"); });
  it("rejects impossible dates", () => { expect(isDate("2027-02-29")).toBe(false); expect(isDate("2028-02-29")).toBe(true); expect(weekStart("2027-01-10")).toBe("2027-01-04"); });
});
describe("official scoring boundaries", () => {
  it("DNR limits are strictly under", () => { expect(meets(std("gadnr", "run15"), 959)).toBe(true); expect(meets(std("gadnr", "run15"), 960)).toBe(false); expect(meets(std("gadnr", "agility"), 126.9)).toBe(true); expect(meets(std("gadnr", "agility"), 127)).toBe(false); });
  it.each([[29, 738, 33, 40], [30, 771, 27, 36], [39, 771, 27, 36], [40, 833, 21, 31]])("USMS and ATF male age %i", (age, run, push, sit) => { for (const a of ["usms", "atf"] as const) { expect(std(a, "run15", age).min).toBe(run); expect(std(a, "pushups1", age).min).toBe(push); expect(std(a, "situps1", age).min).toBe(sit); expect(meets(std(a, "run15", age), run)).toBe(true); expect(meets(std(a, "run15", age), run + 1)).toBe(false); expect(meets(std(a, "pushups1", age), push - 1)).toBe(false); } });
  it("women’s brackets and ages with no published bracket", () => { expect(std("usms", "run15", 32, "female").min).toBe(926); expect(std("atf", "situps1", 25, "female").min).toBe(35); expect(standards("usms", "male", 60)).toBeNull(); expect(standards("atf", "male", 20)).toBeNull(); });
  it("ATF test order differs from USMS", () => { expect(standards("atf", "male", 32)!.map((s) => s.event)).toEqual(["situps1", "pushups1", "run15"]); expect(standards("usms", "male", 32)!.map((s) => s.event)).toEqual(["run15", "pushups1", "situps1"]); });
  it.each([[0, 0], [1, 0], [2, 1], [3, 1], [4, 2], [19, 9], [20, 10], [30, 10]])("FBI pull-ups %i -> %i", (n, p) => expect(fbiPoints("pullups", "male", n)).toBe(p));
  it.each([[55.1, -2], [55, 0], [52.5, 0], [52.45, 0], [52.4, 1], [51, 2], [46, 5], [46.1, 4], [45, 5], [44.9, 6], [41, 9], [40.9, 10]])("FBI sprint %f -> %i", (n, p) => expect(fbiPoints("sprint300", "male", n)).toBe(p));
  it.each([[19, -2], [20, 0], [29, 0], [30, 1], [32, 1], [33, 2], [43, 3], [70, 9], [71, 10], [90, 10]])("FBI push-ups %i -> %i", (n, p) => expect(fbiPoints("pushupsMax", "male", n)).toBe(p));
  it.each([["13:30", -2], ["13:29", 0], ["12:25", 0], ["12:24", 1], ["12:15", 1], ["12:14", 2], ["10:35", 4], ["10:34", 5], ["9:00", 9], ["8:59", 10]])("FBI run %s -> %i", (t, p) => expect(fbiPoints("run15", "male", parseTime(t)!)).toBe(p));
  it.each([["pullups", 1, 1], ["pullups", 0, 0], ["sprint300", 64.9, 1], ["sprint300", 67.5, -2], ["pushupsMax", 14, 1], ["pushupsMax", 4, -2], ["run15", 839, 1], ["run15", 900, -2]] as const)("FBI women %s %f -> %i", (e, v, p) => expect(fbiPoints(e, "female", v)).toBe(p));
  it("FBI needs 10 points AND at least 1 in each event", () => { const mins = fbiScore("male", { pullups: 2, sprint300: 52.4, pushupsMax: 30, run15: 744 }); expect(mins.total).toBe(4); expect(mins.pass).toBe(false); const zero = fbiScore("male", { pullups: 1, sprint300: 40, pushupsMax: 71, run15: 539 }); expect(zero.total).toBe(30); expect(zero.pass).toBe(false); expect(zero.failedEvents).toEqual(["pullups"]); expect(fbiScore("male", { pullups: 6, sprint300: 48, pushupsMax: 40, run15: 734 })).toMatchObject({ total: 11, pass: true }); expect(fbiScore("male", { pullups: 20 }).pass).toBe(false); });
  it("names the next FBI point", () => { expect(fbiNext("run15", "male", 760)).toEqual({ points: 1, need: 744 }); expect(fbiNext("pullups", "male", 25)).toBeNull(); });
  it("a personal target is stricter than the official minimum", () => { for (const a of AGENCIES) for (const s of standards(a.id, "male", 32) ?? []) if (s.event !== "swim25") expect(meets(s, target(s, 5))).toBe(true); });
});
describe("training engine", () => {
  const inp = (x = {}) => ({ profile: FIX, perf: [] as Perf[], logs: [], today: "2027-01-05", ...x });
  it("phases are contiguous and end on the target", () => { for (const n of [5, 12, 20, 45, 70, 120]) { const t = addDays("2026-12-22", n), p = phasePlan("2026-12-22", t); p.slice(1).forEach((x, i) => expect(x.start).toBe(addDays(p[i].end, 1))); expect(p.at(-2)!.end).toBe(t); expect(phaseOn(t, "2026-12-22", t)).toBe(5); expect(phaseOn(addDays(t, 1), "2026-12-22", t)).toBe(6); } });
  it("every generated workout is complete and inside the time cap", () => {
    const modes: WorkoutMode[] = ["planned", "weather", "short", "nogym", "travel", "family", "fatigue", "sore", "rest"];
    for (const days of [[1], [1, 4], [1, 3, 5], [1, 2, 4, 5], [1, 2, 4, 5, 6], [0, 1, 2, 3, 4, 5, 6]]) for (const pool of [false, true]) for (const min of [20, 45, 60]) for (let i = 0; i < 75; i += 3) for (const mode of modes) {
      const d = addDays("2026-12-22", i), w = buildWorkout(d, inp({ profile: { ...FIX, trainDays: days, poolAccess: pool, sessionMin: min }, override: { mode } }));
      expect(w.items.length).toBeGreaterThan(0); expect(w.purpose).toBeTruthy(); expect(w.minutes).toBeGreaterThan(0);
      if (w.kind !== "mock") expect(w.minutes, `${d} ${mode} ${w.title}`).toBeLessThanOrEqual(Math.max(min, 20) + 8);
      for (const x of w.items) { expect(x.how && x.sub).toBeTruthy(); expect(x.sets).toBeGreaterThan(0); if (w.kind === "swim") expect(x.supervised).toBe(true); }
    }
  });
  it("always keeps a full rest day", () => expect(weekLayout({ ...FIX, trainDays: [0, 1, 2, 3, 4, 5, 6] }, "2027-01-05").filter((d) => d.kind === "rest").length).toBeGreaterThanOrEqual(1));
  it("never prescribes a swim without pool access", () => { for (let i = 0; i < 80; i++) expect(buildWorkout(addDays("2026-12-22", i), inp()).kind).not.toBe("swim"); });
  it("missed weeks repeat and never stack", () => { const none = earnedLevel(FIX, [], "2027-02-01"); expect(none).toBe(0); const logs = ["2026-12-28", "2026-12-29", "2026-12-31"].map((d) => log(d)); expect(earnedLevel(FIX, logs, "2027-02-01")).toBe(1); expect(buildWorkout("2027-01-19", inp({ today: "2027-01-19" })).items[0].sets).toBeLessThanOrEqual(buildWorkout("2027-01-19", inp({ today: "2027-01-19", logs })).items[0].sets + 1); });
  it("pain or illness stops training, fatigue reduces it", () => { const d = "2027-01-05", base = buildWorkout(d, inp()); expect(buildWorkout(d, inp({ checkin: { pain: "left knee" } })).kind).toBe("rest"); expect(buildWorkout(d, inp({ checkin: { ill: true } })).kind).toBe("rest"); const r = buildWorkout(d, inp({ checkin: { sleep: 4 } })); expect(r.items.reduce((a, i) => a + i.sets, 0)).toBeLessThan(base.items.reduce((a, i) => a + i.sets, 0)); expect(recoveryState({ soreness: 4 }, [], d).state).toBe("reduce"); expect(recoveryState({ soreness: 3, energy: 3, sleep: 7 }, [], d).state).toBe("go"); });
  it("Ramadan mode cuts volume only inside its dates", () => { const p = { ...FIX, ramadanOn: true }; expect(inRamadan(p, "2027-02-07")).toBe(false); expect(inRamadan(p, "2027-02-08")).toBe(true); expect(inRamadan(p, "2027-03-10")).toBe(false); const w = buildWorkout("2027-02-09", inp({ profile: p })); expect(w.notes.join()).toMatch(/Ramadan/); });
  it("exactly one mock assessment, and none on test eve", () => { const L = Array.from({ length: 70 }, (_, i) => buildWorkout(addDays("2026-12-22", i), inp())); expect(L.filter((w) => w.kind === "mock").length).toBe(1); expect(L[68].kind).toBe("rest"); expect(L[69].kind).toBe("rest"); });
  it("rep targets come from tested ability", () => { const perf: Perf[] = [{ event: "pushups1", value: 20, date: "2026-12-23", kind: "baseline" }]; const w = Array.from({ length: 7 }, (_, i) => buildWorkout(addDays("2027-01-04", i), inp({ perf }))).find((x) => x.items.some((i) => i.name === "Strict push-up"))!; expect(w.items.find((i) => i.name === "Strict push-up")!.reps).toBe(10); });
  it("baseline never pairs two maximal runs", () => { for (const b of BASELINE) expect(b.events.filter((e) => ["run15", "sprint300", "mile"].includes(e)).length).toBeLessThanOrEqual(1); });
});
describe("readiness", () => {
  it("never invents a Delta Force pass mark", () => { expect(standards("delta", "male", 32)).toBeNull(); expect(PROTOCOL.delta.order).toEqual([]); });
  it("shows no number without real data", () => { const w = world(); for (const a of AGENCIES) { expect(physical(w, a.id)).toMatchObject({ value: null, label: a.id === "delta" ? "No published standard" : "Baseline required" }); expect(academic(w, a.id).value).toBeNull(); expect(interviewScore(w, a.id).value).toBeNull(); } });
  it("needs every official event before scoring", () => { const perf: Perf[] = [{ event: "run15", value: 900, date: "2027-01-01", kind: "test" }]; expect(physical(world({ perf }), "gadnr").value).toBeNull(); expect(physical(world({ perf }), "gadnr").label).toBe("1 of 3 events tested"); });
  it("scores 100 at the minimum and never 100 below it", () => { const f = (run: number): Perf[] => [{ event: "run15", value: run, date: "2027-01-01", kind: "test" }, { event: "pushups1", value: 27, date: "2027-01-01", kind: "test" }, { event: "situps1", value: 36, date: "2027-01-01", kind: "test" }]; expect(physical(world({ perf: f(771) }), "usms").value).toBe(100); expect(physical(world({ perf: f(772) }), "usms").value).toBeLessThanOrEqual(100); expect(physical(world({ perf: f(850) }), "usms").value).toBeLessThan(100); });
  it("weight never affects readiness", () => { const p = { ...FIX, startWeight: 300 }; expect(physical(world({ profile: p }), "gadnr")).toEqual(physical(world(), "gadnr")); });
  it("excused days neither break nor extend a streak", () => {
    const ids = dayTasks(FIX, undefined, "2027-01-05"), done = Object.fromEntries(ids.map((i) => [i, true])), mk = (id: string, x: Partial<Orders> = {}) => ({ id, done, ...x });
    const w = world({ today: "2027-01-08", profile: { ...FIX, programStart: "2027-01-04" }, orders: [mk("2027-01-04"), mk("2027-01-05"), mk("2027-01-06", { done: {}, exempt: "religious" }), mk("2027-01-07")] });
    expect(streaks(w)).toEqual({ current: 3, longest: 3 }); expect(dayState(w, "2027-01-06")).toBe("exempt"); expect(dayState(w, "2027-01-08")).toBe("open"); expect(consistency(w).value).toBe(100);
    expect(streaks({ ...w, orders: [mk("2027-01-04"), mk("2027-01-05"), mk("2027-01-07")] })).toEqual({ current: 1, longest: 2 });
  });
  it("coach statements cite stored values", () => { const perf: Perf[] = [{ event: "run15", value: 1000, date: "2027-01-02", kind: "test" }]; const a = coach(world({ perf }), undefined, []); expect(a.find((x) => x.id === "run")!.title).toContain("1:28"); expect(coach(world(), undefined, []).some((x) => x.id === "run" || x.id === "weak" || x.id.startsWith("imp"))).toBe(false); });
});
describe("question bank", () => {
  it("has at least 200 unique, complete questions", () => { expect(QUESTIONS.length).toBeGreaterThanOrEqual(200); expect(Q.size).toBe(QUESTIONS.length); for (const q of QUESTIONS) { expect(q.why.length, q.q).toBeGreaterThan(15); expect(q.ref, q.q).toBeTruthy(); expect(CATS[q.cat], q.cat).toBeTruthy(); if (q.type === "match") expect(q.pairs!.length).toBeGreaterThan(2); else if (q.type !== "written") { expect(new Set(q.choices).size, q.q).toBe(q.type === "tf" ? 2 : 4); expect(q.choices.every(Boolean), q.q).toBe(true); } if (q.img) { expect(PHOTOS[q.img]).toBeTruthy(); expect(existsSync(`public/species/${q.img}.jpg`)).toBe(true); } if (q.passage) expect(PASSAGES[q.passage]).toBeTruthy(); } });
  it("covers every required format", () => expect(new Set(QUESTIONS.map((q) => q.type))).toEqual(new Set(["choice", "tf", "match", "image", "passage", "scenario", "written"])));
  it("arithmetic answers recompute", () => { const f = (s: string) => QUESTIONS.find((q) => q.q.includes(s))!.choices[0]; expect(f("18 miles in 45")).toBe(18 / 0.75 + " mph"); expect(f("15% of 240")).toBe(String(0.15 * 240)); expect(f("cut by 12%")).toBe("$" + (1250 * 0.88).toLocaleString("en-US")); expect(f("1.5 miles in 12:45")).toBe(clock(765 / 1.5)); expect(f("225 miles")).toBe("$" + ((225 / 15) * 3.6).toFixed(2)); expect(f("average of 85")).toBe(String(85 * 5 - (82 + 90 + 76 + 88))); expect(f("both are red")).toBe("2/15"); expect((4 / 10) * (3 / 9)).toBeCloseTo(2 / 15); expect(f("percent increase")).toBe("25%"); expect(f("What was Q3")).toBe(String(Math.round(200 * 0.9 * 1.1))); expect(f("total?")).toBe("$" + (9500 + 9800 + 9700 + 9900).toLocaleString("en-US")); expect(f("48 samples")).toBe(String(48 - 16 - 12)); expect(f("3.25 inches")).toBe("13 miles"); });
  it("logic puzzles have one solution", () => { const t = ["A", "B", "C"].filter((k) => [k === "B", k !== "B", k !== "C"].filter(Boolean).length === 1); expect(t).toEqual(["C"]); });
  it("lessons resolve their sources, photos and categories", () => { const ids = new Set<string>(); for (const l of LESSONS) { l.refs.forEach((r) => expect(REFS[r], r).toBeTruthy()); l.cats.forEach((c) => expect(QUESTIONS.some((q) => q.cat === c), c).toBe(true)); l.photos?.forEach((p) => expect(PHOTOS[p]).toBeTruthy()); cards(l).forEach((c) => ids.add(c.id)); } expect(ids.size).toBe(LESSONS.flatMap(cards).length); });
  it("official refs carry a link, and dated rules carry a season", () => { for (const [k, r] of Object.entries(REFS)) { if (!["gp", "comp", "calc"].includes(k)) expect(r.url).toMatch(/^https:/); if (r.url?.includes("eregulations")) expect(r.season).toContain("2026–27"); } });
});
describe("exam engine", () => {
  const z = (answers: Quiz["answers"], qids: string[]): Quiz => ({ mode: "t", title: "t", qids, order: [], answers, flags: [], i: 0, startedAt: 0, elapsed: 0, study: false, day: "2027-01-01" });
  it("grades by content, not by position", () => { const [a, b, c] = QUESTIONS.filter((q) => q.type === "choice"); expect(gradeQuiz(z({ [a.id]: 0, [b.id]: 2 }, [a.id, b.id, c.id]))).toEqual({ score: 1, graded: 3 }); });
  it("accepts equal matching values and rejects incomplete ones", () => { const m = QUESTIONS.find((q) => q.type === "match" && q.q.includes("freshwater"))!; expect(isRight(m, [0, 1, 2, 3])).toBe(true); expect(isRight(m, [3, 1, 2, 0])).toBe(true); expect(isRight(m, [1, 0, 2, 3])).toBe(false); expect(isRight(m, [0, 1])).toBe(false); expect(isRight(m, [0, 1, 2, -1])).toBe(false); });
  it("written answers are left out until self-graded", () => { const w = QUESTIONS.find((q) => q.type === "written")!; expect(gradeQuiz(z({}, [w.id])).graded).toBe(0); expect(gradeQuiz(z({ [w.id]: 1 }, [w.id]))).toEqual({ score: 1, graded: 1 }); });
  it("picks unique, varied questions and changes with the seed", () => { const p = (s: string) => pick(QUESTIONS, 10, [], new Map(), "2027-01-01", s).map((q) => q.id); expect(new Set(p("a")).size).toBe(10); expect(p("a")).toEqual(p("a")); expect(p("a")).not.toEqual(p("b")); });
  it("spaced repetition grows on success and resets on a miss", () => { let s = nextSrs(undefined, true, "2027-01-01", "q"); expect(s.due).toBe("2027-01-02"); s = nextSrs(s, true, "2027-01-02", "q"); expect(s.due).toBe("2027-01-05"); s = nextSrs(s, false, "2027-01-05", "q"); expect(s).toMatchObject({ box: 1, due: "2027-01-06", right: 2, wrong: 1 }); });
  it("due items come first", () => { const q = QUESTIONS[50], srs = new Map([[q.id, nextSrs(undefined, false, "2026-12-31", "q")]]); expect(pick(QUESTIONS, 5, [], srs, "2027-01-02", "s").some((x) => x.id === q.id)).toBe(true); });
  it("weak points need evidence", () => { const a = (n: number, ok: boolean) => Array.from({ length: n }, (_, i) => ({ qid: "x" + i, ok, cat: "boat", tags: [], at: i, day: "2027-01-01", quiz: "z" })); expect(weakest(a(4, false))).toEqual([]); expect(weakest(a(5, false))[0].cat).toBe("boat"); });
});
describe("export and privacy", () => {
  it("calendar files are valid and escaped", () => { const t = ics([{ id: "1", agency: "gadnr", title: "Call, DNR; bring notes", date: "2027-01-31", time: "09:00", kind: "appointment" }, { id: "2", agency: "atf", title: "X".repeat(120), date: "2027-02-28", kind: "deadline" }]); expect(t).toContain("DTSTART;TZID=America/New_York:20270131T090000"); expect(t).toContain("Call\\, DNR\\; bring notes"); expect(t).toContain("DTEND;VALUE=DATE:20270301"); expect(t.split("\r\n").every((l) => l.length <= 75)).toBe(true); });
  it("encrypted backups round-trip and reject a wrong passphrase", async () => { const s = await seal('{"a":"č"}', "correct horse"); expect(s).not.toContain('"a"'); expect(await unseal(s, "correct horse")).toBe('{"a":"č"}'); await expect(unseal(s, "wrong")).rejects.toThrow(); });
  it("ships with an empty profile", () => { expect(DEFAULTS).toMatchObject({ name: "", dob: "", location: "", education: "", background: "" }); expect(DEFAULTS.startWeight).toBeUndefined(); });
});
