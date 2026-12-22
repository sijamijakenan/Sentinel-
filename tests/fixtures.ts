/** FICTIONAL test data. Never imported by the application. */
import type { Profile, WorkoutLog } from "@/lib/types";
import { DEFAULTS } from "@/components/world";
import type { World } from "@/lib/readiness";
import { LESSONS } from "@/lib/content/lessons";
import { subjectOf } from "@/lib/content/questions";
export const FIX: Profile = { ...DEFAULTS, name: "Test Fixture", dob: "1990-02-15", programStart: "2026-12-22", equipment: ["bike"], onboarded: true };
export const log = (day: string, x: Partial<WorkoutLog> = {}): WorkoutLog => ({ planId: day, day, title: "x", kind: "run", plan: {} as never, sets: {}, startedAt: 0, finishedAt: 0, activeSec: 1800, completion: 1, ...x });
export const world = (x: Partial<World> = {}): World => ({ profile: FIX, perf: [], logs: [], answers: [], lessons: [], stories: [], practice: [], orders: [], agencies: {}, today: "2027-01-10", lessonIndex: LESSONS, subjectOf, ...x });
