import ga from "./bank.ga";
import core from "./bank.core";
import { REFS, type Ref } from "./refs";
import { PASSAGES } from "./passages";
export const REVIEWED = "2026-12-21";
export type QType = "choice" | "tf" | "match" | "image" | "passage" | "scenario" | "written";
export interface Question { id: string; type: QType; cat: string; subject: string; diff: 1 | 2 | 3; q: string; choices: string[]; pairs?: [string, string][]; why: string; ref: Ref; img?: string; passage?: string; reviewed: string }
export const CATS: Record<string, { name: string; subject: string }> = {
  hunt: { name: "Hunting regulations", subject: "ga" }, lic: { name: "Licenses and permits", subject: "ga" }, fish: { name: "Freshwater fishing", subject: "ga" }, trout: { name: "Trout regulations", subject: "ga" },
  salt: { name: "Saltwater fishing", subject: "ga" }, boat: { name: "Boating law and safety", subject: "ga" }, agency: { name: "DNR and the game warden role", subject: "ga" }, lands: { name: "Public and private land", subject: "ga" },
  cons: { name: "Conservation and management", subject: "ga" }, safe: { name: "Hunter and water safety", subject: "ga" }, nav: { name: "Navigation and geography", subject: "ga" }, wild: { name: "Wildlife identification", subject: "ga" },
  read: { name: "Reading comprehension", subject: "read" }, memory: { name: "Memory and observation", subject: "read" }, logic: { name: "Deductive reasoning", subject: "reason" }, induct: { name: "Inductive reasoning", subject: "reason" },
  crit: { name: "Critical thinking", subject: "reason" }, math: { name: "Basic mathematics", subject: "math" }, numer: { name: "Numerical reasoning", subject: "math" }, gram: { name: "Grammar", subject: "write" }, write: { name: "Report writing", subject: "write" },
  detail: { name: "Attention to detail", subject: "read" }, judge: { name: "Professional judgment", subject: "judge" }, conflict: { name: "Conflict resolution", subject: "judge" }, lead: { name: "Leadership", subject: "judge" }, time: { name: "Time management", subject: "judge" },
  ethics: { name: "Ethics", subject: "ethics" }, usms: { name: "U.S. Marshals facts", subject: "federal" }, atf: { name: "ATF facts", subject: "federal" }, fbi: { name: "FBI facts", subject: "federal" },
};
export const SUBJECTS: Record<string, string> = { ga: "Georgia Game Warden", post: "POST Entrance Exam", read: "Reading and observation", reason: "Reasoning", math: "Quantitative", write: "Writing", judge: "Judgment and leadership", ethics: "Ethics", federal: "Federal agencies", interview: "Interview" };
export const subjectOf = (cat: string) => CATS[cat]?.subject ?? "";
const TYPES: Record<string, QType> = { c: "choice", t: "tf", m: "match", i: "image", p: "passage", s: "scenario", w: "written" };
/** Stable id from the text, so history survives reordering of the bank. */
function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); }
function parse(line: string): Question {
  const a = line.split("|"), [k, cat, d, q] = a, type = TYPES[k];
  const base = { id: `${cat}-${hash(q + (type === "image" ? a[10] : ""))}`, type, cat, subject: subjectOf(cat), diff: Number(d) as 1 | 2 | 3, q, reviewed: REVIEWED };
  if (type === "tf") return { ...base, choices: a[4] === "True" ? ["True", "False"] : ["False", "True"], why: a[5], ref: REFS[a[6]] };
  if (type === "match") return { ...base, choices: [], pairs: a[4].split(";").map((x) => x.split("=") as [string, string]), why: a[5], ref: REFS[a[6]] };
  return { ...base, choices: type === "written" ? [] : a.slice(4, 8), why: a[8], ref: REFS[a[9]], img: type === "image" ? a[10] : undefined, passage: type === "passage" ? a[10] : undefined };
}
export const QUESTIONS: Question[] = [ga, core].flatMap((t) => t.split("\n").filter((l) => l && l[0] !== "#").map(parse));
export const Q = new Map(QUESTIONS.map((q) => [q.id, q]));
export { PASSAGES };
/** Photo credits. All files come from Wikimedia Commons and were cropped to fit. */
export const PHOTOS: Record<string, { by: string; lic: string; url: string }> = Object.fromEntries(([
  ["deer", "USDA photo by Scott Bauer", "Public domain", "White-tailed_deer.jpg"], ["turkey", "Paul Danese", "CC BY-SA 4.0", "20260428_tom_wild_turkey_matthaei_botanical_gardens_PD08952.jpg"],
  ["bear", "Diginatur", "CC BY-SA 3.0", "01_Schwarzbär.jpg"], ["bobcat", "Becker1999 (Paul and Cathy)", "CC BY 2.0", "Bobcat_at_Columbus_Zoo_Boo.jpg"],
  ["brook-trout", "Jay Fleming, U.S. National Park Service", "Public domain", "Brook_trout_in_water.jpg"], ["brown-trout", "USFWS Mountain-Prairie", "Public domain", "Brown_Trout_(Salmo_trutta)_(53678765394).jpg"],
  ["channel-catfish", "USFWS Mountain-Prairie", "Public domain", "Channel_Catfish_(Ictalurus_punctatus)_white_background.jpg"], ["largemouth-bass", "USFWS Mountain-Prairie", "Public domain", "Largemouth_Bass_(Micropterus_salmoides)_June_2023_(cropped).jpg"],
  ["red-drum", "NOAA", "Public domain", "Redfish_or_Red_drum.webp"], ["wood-duck", "Chuck Homler d/b/a FocusOnWildlife", "CC BY-SA 4.0", "Wood_Duck_Wissahickon_Creek.png"],
  ["mourning-dove", "Rhododendrites", "CC BY-SA 4.0", "Mourning_dove_perched_(61179).jpg"], ["bobwhite", "Matt Tillett", "CC BY 2.0", "Colinus_virginianus_Chincoteague.jpg"],
  ["alligator", "Postdlf", "CC BY-SA 3.0", "American_Alligator.jpg"], ["gopher-tortoise", "Judy Gallagher", "CC BY 2.0", "Gopher_Tortoise_-_Gopherus_polyphemus,_Lake_June-in-Winter_Scrub_State_Park,_Lake_Placid,_Florida_-_31527638716.jpg"],
] as const).map(([k, by, lic, f]) => [k, { by, lic, url: "https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(f) }]));
