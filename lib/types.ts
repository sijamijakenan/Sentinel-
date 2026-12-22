import type { AgencyId, EventId, Sex } from "./standards";
export interface Profile {
  name: string; dob: string; sex: Sex; location: string; startWeight?: number; targetWeight?: number; workoutTime: string;
  education: string; background: string; qualifications: string; languages: string; circumstances: string;
  heightIn?: number; restingHr?: number; weeklyMiles?: number; bikeExperience?: string; swimAbility?: "none" | "basic" | "confident"; poolAccess?: boolean;
  agilityExperience?: string; injuries?: string; medicalClearance?: boolean; experience?: "new" | "some" | "regular"; sleepHours?: number;
  equipment: string[]; trainDays: number[]; sessionMin: number; bufferPct: number;
  programStart?: string; trainingTarget: string; confirmedExam?: string; windowStart?: string; windowEnd?: string;
  ramadanOn: boolean; ramadanStart: string; ramadanEnd: string; ramadanSlot: "beforeIftar" | "afterTaraweeh" | "afterSuhoor"; ramadanTime: string;
  onboarded?: boolean; sound: boolean; vibrate: boolean; schedule: Block[]; trackers: string[]; notify?: boolean;
}
export interface Block { id: string; time: string; label: string; kind: "life" | "workout" | "study" | "quiz" | "faith" | "family" | "prep" | "app"; days?: number[] }
export interface Perf { event: EventId; value: number; date: string; kind: "baseline" | "test" | "training"; note?: string }
export interface Checkin { weight?: number; waist?: number; restingHr?: number; sleep?: number; energy?: number; soreness?: number; stress?: number; nutrition?: number; water?: number; pain?: string; ill?: boolean; fasting?: boolean }
export type Exempt = "rest" | "illness" | "religious" | "family";
export interface Orders { done: Record<string, boolean>; moved?: Record<string, string>; added?: { id: string; label: string }[]; trackers?: Record<string, boolean>; exempt?: Exempt; note?: string; eod?: Partial<Record<"accomplished" | "missed" | "learned" | "physical" | "improve", string>> }
export interface Answer { qid: string; ok: boolean; cat: string; tags: string[]; at: number; day: string; quiz: string }
export interface Quiz { mode: string; title: string; qids: string[]; order: number[][]; answers: Record<string, number | string | number[]>; flags: string[]; i: number; startedAt: number; elapsed: number; limitSec?: number; study: boolean; finishedAt?: number; score?: number; graded?: number; day: string }
export interface Srs { box: number; due: string; right: number; wrong: number; kind: "q" | "card" }
export interface LessonState { done?: boolean; bookmark?: boolean; note?: string; marks?: string[]; checks?: Record<string, boolean>; cards?: boolean }
export interface StageState { state: "todo" | "active" | "done" | "na"; date?: string; note?: string }
export interface AgencyState { stages: Record<string, StageState>; appNumber?: string; applyUrl?: string; recruiter?: { name?: string; email?: string; phone?: string }; followUp?: string; notes?: string; checks: Record<string, boolean>; docs: Record<string, boolean>; status?: string; manualStd?: { label: string; value: string }[] }
export interface CustomAgency { name: string; role: string; url: string; notes?: string }
export interface Evt { agency: string; title: string; date: string; time?: string; kind: "deadline" | "appointment" | "exam" | "followup"; note?: string; done?: boolean; confirmed?: boolean }
export interface Story { title: string; tags: string[]; s: string; t: string; a: string; r: string; lesson?: string }
export interface Practice { q: string; prompt: string; sec: number; date: string; rubric: Record<string, number>; note?: string; agency: string; words?: number; fillers?: number; panel?: string }
export interface Review { wins: string; misses: string; adjust: string; focus: string }
export interface StudyLog { day: string; min: number; topic: string }
export interface Override { mode: WorkoutMode; reason?: string }
export type WorkoutMode = "planned" | "weather" | "short" | "nogym" | "travel" | "family" | "fatigue" | "sore" | "rest";

export type ItemKind = "reps" | "hold" | "interval" | "distance" | "steady" | "test";
export interface Item { name: string; kind: ItemKind; sets: number; reps?: number; sec?: number; meters?: number; restSec: number; pace?: string; how: string; sub: string; test?: EventId; supervised?: boolean }
export interface Workout { id: string; date: string; kind: "run" | "strength" | "agility" | "bike" | "swim" | "recovery" | "mock" | "rest"; title: string; purpose: string; agencies: (AgencyId | "all")[]; phase: number; warmup: string[]; items: Item[]; cooldown: string[]; minutes: number; difficulty: number; notes: string[]; adjusted?: string }
export interface SetLog { reps?: number; sec?: number; done?: boolean; skipped?: boolean; subbed?: boolean; laps?: number[] }
export interface WorkoutLog { planId: string; day: string; title: string; kind: Workout["kind"]; plan: Workout; sets: Record<string, SetLog>; startedAt: number; finishedAt: number; activeSec: number; rpe?: number; miles?: number; bikeMin?: number; pain?: boolean; note?: string; completion: number }
export interface ActiveWorkout { plan: Workout; step: number; sets: Record<string, SetLog>; startedAt: number; activeMs: number; runningSince?: number; restEndsAt?: number; restLeftMs?: number; timer?: { startedAt?: number; accMs: number; laps: number[]; limitSec?: number } }
