"use client";
import { useEffect, useMemo, useState } from "react";
import { all, get, patch, put, uid, useData } from "@/lib/store";
import { addDays, dayOf } from "@/lib/dates";
import type { AgencyState, Answer, Block, Checkin, Evt, LessonState, Orders, Override, Perf, Practice, Profile, Srs, Story, StudyLog, WorkoutLog } from "@/lib/types";
import type { World } from "@/lib/readiness";
import type { Inputs } from "@/lib/training";
import { LESSONS } from "@/lib/content/lessons";
import { subjectOf } from "@/lib/content/questions";

export const SCHEDULE: Block[] = [
  { id: "wake", time: "05:00", label: "Wake up", kind: "life" }, { id: "warm", time: "05:15", label: "Warm-up and mobility", kind: "workout" },
  { id: "pt", time: "05:30", label: "Assigned physical training", kind: "workout" }, { id: "recover", time: "06:15", label: "Recovery and breakfast", kind: "life" },
  { id: "study", time: "12:00", label: "15-minute study session", kind: "study" }, { id: "quiz", time: "18:00", label: "Daily quiz", kind: "quiz" },
  { id: "family", time: "19:00", label: "Family time", kind: "family" }, { id: "prep", time: "20:30", label: "Gear and tomorrow’s plan", kind: "prep" }, { id: "wind", time: "21:30", label: "Wind down", kind: "life" },
];
/** Neutral defaults. The owner’s own details arrive only through setup or Settings. */
export const DEFAULTS: Profile = {
  name: "", dob: "", sex: "male", location: "", workoutTime: "05:00", education: "", background: "", qualifications: "", languages: "", circumstances: "",
  equipment: [], trainDays: [1, 2, 4, 5, 6], sessionMin: 45, bufferPct: 5, trainingTarget: "2027-03-01", windowStart: "2027-03-01", windowEnd: "2027-03-31",
  ramadanOn: false, ramadanStart: "2027-02-08", ramadanEnd: "2027-03-09", ramadanSlot: "beforeIftar", ramadanTime: "17:15",
  sound: false, vibrate: true, schedule: SCHEDULE, trackers: ["Sleep", "Nutrition", "Hydration", "Reading"],
};
export const TRACKERS = ["Prayer", "Family commitments", "Sleep", "Nutrition", "Hydration", "Reading", "Recovery", "Study time", "Workouts", "Application tasks"];
export const saveProfile = (p: Partial<Profile>) => patch<Profile>("profile", "me", p);
export function useToday() {
  const [d, set] = useState(() => dayOf());
  useEffect(() => { const f = () => set(dayOf()); const t = setInterval(f, 20_000); document.addEventListener("visibilitychange", f); return () => { clearInterval(t); document.removeEventListener("visibilitychange", f); }; }, []);
  return d;
}
export function useNow(ms = 1000) {
  const [n, set] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => set(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return n;
}
export const profileOf = (): Profile => ({ ...DEFAULTS, ...(get<Profile>("profile", "me") ?? {}) });
export interface Full extends World { checkins: (Checkin & { id: string })[]; checkin?: Checkin; srs: (Srs & { id: string })[]; events: (Evt & { id: string })[]; study: StudyLog[]; inputs: (d: string) => Inputs }
export function useWorld(): Full {
  const v = useData(), today = useToday();
  return useMemo(() => {
    void v;
    const profile = profileOf(), perf = all<Perf>("perf"), logs = all<WorkoutLog>("workout");
    const agencies = Object.fromEntries(all<AgencyState>("agency").map((a) => [a.id, a]));
    const checkin = get<Checkin>("checkin", today);
    return {
      profile, perf, logs, agencies, today, checkin, answers: all<Answer>("answer"), lessons: all<LessonState>("lesson"), stories: all<Story>("story"), practice: all<Practice>("practice"),
      orders: all<Orders>("orders"), lessonIndex: LESSONS, subjectOf, checkins: all<Checkin>("checkin").sort((a, b) => (a.id < b.id ? -1 : 1)), srs: all<Srs>("srs"),
      events: all<Evt>("event").sort((a, b) => (a.date + (a.time ?? "") < b.date + (b.time ?? "") ? -1 : 1)), study: all<StudyLog>("studylog"),
      inputs: (d: string) => ({ profile, perf, logs, checkin, override: get<Override>("override", d), today }),
    };
  }, [v, today]);
}
export const EMPTY_AGENCY: AgencyState = { stages: {}, checks: {}, docs: {} };
export const agencyState = (id: string): AgencyState => ({ ...EMPTY_AGENCY, ...(get<AgencyState>("agency", id) ?? {}) });
export const saveAgency = (id: string, p: Partial<AgencyState>) => put("agency", id, { ...agencyState(id), ...p });
export const logStudy = (day: string, min: number, topic: string) => { if (min >= 0.3) put<StudyLog>("studylog", uid(), { day, min: Math.round(min * 10) / 10, topic }); };
export const markOrder = (day: string, kind: Block["kind"]) => {
  const o = get<Orders>("orders", day) ?? { done: {} }, done = { ...o.done };
  for (const b of profileOf().schedule) if (b.kind === kind) done[b.id] = true;
  put<Orders>("orders", day, { ...o, done });
};
/** Latest morning weight and 7-day mean, both from stored check-ins. */
export function weights(checkins: (Checkin & { id: string })[], today: string) {
  const w = checkins.filter((c) => c.weight), last = w[w.length - 1];
  const wk = w.filter((c) => c.id > addDays(today, -7));
  return { last, avg: wk.length ? wk.reduce((a, c) => a + c.weight!, 0) / wk.length : null, all: w };
}
export const go = (h: string) => { location.hash = "#/" + h; };
