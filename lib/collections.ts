/** Every kind of user record the app stores. The server rejects anything else. */
export const COLLECTIONS = [
  "profile", "perf", "checkin", "workout", "override", "orders", "quiz", "answer", "srs",
  "lesson", "agency", "event", "story", "practice", "review", "studylog", "customAgency", "active",
] as const;
export type Collection = (typeof COLLECTIONS)[number];
