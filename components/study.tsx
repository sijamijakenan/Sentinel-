"use client";
import { useEffect, useRef, useState } from "react";
import { Bar, Check, Commit, Empty, PageHead, Panel, Src } from "./ui";
import { go, logStudy, markOrder, useWorld, type Full } from "./world";
import { LESSONS, SEASON_END, cards, lesson, seasonOf, type Lesson } from "@/lib/content/lessons";
import { CATS, PHOTOS, Q, QUESTIONS, SUBJECTS } from "@/lib/content/questions";
import { REFS } from "@/lib/content/refs";
import { VERIFIED } from "@/lib/standards";
import { catStats, nextSrs, pick, weakest } from "@/lib/coach";
import { addDays, diffDays, pretty } from "@/lib/dates";
import { examDate } from "@/lib/readiness";
import { all, del, get, patch, put, uid } from "@/lib/store";
import type { LessonState, Quiz, Srs } from "@/lib/types";

/** Study order: Game Warden first, then shared skills, then the federal agencies. */
const ORDER = ["g-role", "p-post", "g-boatlaw", "g-hunting", "g-trout", "g-fishing", "g-license", "g-oral"];
const queue = [...ORDER.map((i) => lesson(i)!), ...LESSONS.filter((l) => !ORDER.includes(l.id))];
export const nextLesson = (w: Pick<Full, "lessons">): Lesson => queue.find((l) => !w.lessons.find((x) => x.id === l.id)?.done) ?? queue[0];
export function startQuiz(w: Full, o: { mode: string; title: string; ids: string[]; study?: boolean; limitSec?: number }) {
  if (!o.ids.length) return;
  const id = uid();
  const order = o.ids.map((q) => { const x = Q.get(q)!; const n = x.type === "match" ? x.pairs!.length : x.choices.length, a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return x.type === "tf" ? a.sort((p, q2) => (x.choices[p] === "True" ? -1 : x.choices[q2] === "True" ? 1 : 0)) : a; });
  put<Quiz>("quiz", id, { mode: o.mode, title: o.title, qids: o.ids, order, answers: {}, flags: [], i: 0, startedAt: Date.now(), elapsed: 0, limitSec: o.limitSec, study: !!o.study, day: w.today });
  go("exam/" + id);
}
const map = (w: Full) => new Map(w.srs.map((s) => [s.id, s as Srs]));
export const daily = (w: Full, n: number) => startQuiz(w, { mode: "daily" + n, title: `Daily ${n}`, ids: pick(QUESTIONS.filter((q) => w.answers.length < 30 ? q.subject !== "federal" : true), n, w.answers, map(w), w.today, w.today + n + w.answers.length).map((q) => q.id) });
export function Study({ arg }: { arg: string[] }) {
  const w = useWorld(), [k, id] = arg;
  if (k === "weak") return <Weak w={w} />;
  if (k === "review") return <Review w={w} />;
  if (k === "exams") return <Exams w={w} />;
  if (k === "notes") return <Notes w={w} />;
  if (k === "schedule") return <Schedule w={w} />;
  if (k === "species") return <Species w={w} />;
  if (k === "cards") return <Cards w={w} id={id} />;
  if (k && lesson(k)) return <LessonView w={w} l={lesson(k)!} />;
  const open = all<Quiz>("quiz").filter((q) => !q.finishedAt), due = w.srs.filter((s) => s.due <= w.today).length;
  return (
    <>
      <PageHead title="Study" sub={`${LESSONS.length} lessons and ${QUESTIONS.length} original questions. All mock exams are independent practice, not official tests.`} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel n="01" title="Daily quiz" className="hot"><p className="muted mb-3">Due reviews and weak subjects come first. Difficulty follows your accuracy.</p><div className="grid grid-cols-2 gap-3"><button className="btn go" onClick={() => daily(w, 5)}>5 questions</button><button className="btn" onClick={() => daily(w, 10)}>10 questions</button></div>{open.map((q) => <div key={q.id} className="row mt-2"><a className="ttl flex-1" href={"#/exam/" + q.id}>Resume {q.title}: {Object.keys(q.answers).length} of {q.qids.length}</a><button className="btn sm stop" onClick={() => del("quiz", q.id)}>Delete</button></div>)}</Panel>
        <Panel n="02" title="Study tools"><div className="grid grid-cols-2 gap-2"><a className="btn sm" href="#/study/weak">Weak Points</a><a className="btn sm" href="#/study/review">Review due ({due})</a><a className="btn sm" href="#/study/exams">Exam simulator</a><a className="btn sm" href="#/study/species">Species ID</a><a className="btn sm" href="#/study/notes">Notes and bookmarks</a><a className="btn sm" href="#/study/schedule">Schedule</a></div></Panel>
      </div>
      {Object.entries(SUBJECTS).map(([s, name], n) => { const L = LESSONS.filter((l) => l.subject === s); if (!L.length) return null; const d = L.filter((l) => w.lessons.find((x) => x.id === l.id)?.done).length; return <Panel key={s} n={String(n + 3).padStart(2, "0")} title={name} className="mt-4" right={<span className="num small muted">{d}/{L.length}</span>}><Bar label={name + " lessons complete"} value={d} max={L.length} /><div className="mt-2 grid gap-x-8 md:grid-cols-2">{L.map((l) => { const st = w.lessons.find((x) => x.id === l.id); return <a key={l.id} className="row border-t !border-line" href={"#/study/" + l.id}><span className="dot" style={{ background: st?.done ? "#9db188" : "#3b453f" }} /><span className="ttl flex-1">{l.title}{st?.done && <span className="sr-only"> (complete)</span>}</span>{st?.bookmark && <span className="tag">Saved</span>}<span className="num small muted">{l.min}m</span></a>; })}</div></Panel>; })}
    </>
  );
}
function Highlighted({ t, marks }: { t: string; marks: string[] }) {
  const hit = marks.find((m) => t.includes(m));
  if (!hit) return <>{t}</>;
  const i = t.indexOf(hit), rest = marks.filter((m) => m !== hit);
  return <><Highlighted t={t.slice(0, i)} marks={rest} /><mark>{hit}</mark><Highlighted t={t.slice(i + hit.length)} marks={rest} /></>;
}
function LessonView({ w, l }: { w: Full; l: Lesson }) {
  const st: LessonState = w.lessons.find((x) => x.id === l.id) ?? {}, set = (x: Partial<LessonState>) => patch<LessonState>("lesson", l.id, x), marks = st.marks ?? [], season = seasonOf(l), qs = QUESTIONS.filter((q) => l.cats.includes(q.cat)), missed = qs.filter((q) => w.srs.some((s) => s.id === q.id && s.wrong > 0 && s.box < 3));
  const t0 = useRef(0); const [sel, setSel] = useState("");
  useEffect(() => { t0.current = Date.now(); const id = l.id; return () => { const m = (Date.now() - t0.current) / 60_000; if (m >= 0.5) logStudy(new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" }), Math.min(m, 45), id); }; }, [l.id]);
  useEffect(() => { const f = () => { const s = getSelection(), t = s?.toString().trim() ?? ""; const el = s?.anchorNode?.parentElement?.closest("[data-mark]"); setSel(el && t.length > 2 && el.textContent?.includes(t) ? t : ""); }; document.addEventListener("selectionchange", f); return () => document.removeEventListener("selectionchange", f); }, []);
  const steps: [string, string][] = [["read", "Read the lesson"], ["cards", "Finish the flashcards"], ["quiz", "Take the practice quiz"], ["explain", "Explain it aloud without looking"]];
  return (
    <article>
      <div className="print-only mb-4 border-b-4 border-black pb-2"><b>SENTINEL STUDY PACKET</b><br />Independent practice material. Not an official publication. Reviewed {pretty(VERIFIED)}.</div>
      <PageHead back="study" title={l.title} sub={`${SUBJECTS[l.subject]}, about ${l.min} minutes`} />
      <div className="mb-4 flex flex-wrap gap-2"><span className="tag">{l.supplemental ? "Supplemental development" : "Tied to a published hiring step"}</span>{season && <span className="tag">{season}</span>}<span className="tag">Reviewed {pretty(VERIFIED)}</span></div>
      {season && w.today > SEASON_END && <div className="panel bad mb-4" role="alert">These season rules expired {pretty(SEASON_END)}. Treat dates and limits as outdated until you check the new guide.</div>}
      <div className="noprint mb-4 flex flex-wrap gap-2"><button className={"btn sm " + (st.bookmark ? "on" : "")} aria-pressed={!!st.bookmark} onClick={() => set({ bookmark: !st.bookmark })}>{st.bookmark ? "Bookmarked" : "Bookmark"}</button><a className="btn sm" href={"#/study/cards/" + l.id}>Flashcards</a><button className="btn sm" onClick={() => startQuiz(w, { mode: "topic", title: l.title, study: true, ids: pick(qs, 10, w.answers, map(w), w.today, uid()).map((q) => q.id) })}>Practice quiz</button>{!!missed.length && <button className="btn sm" onClick={() => startQuiz(w, { mode: "missed", title: "Missed: " + l.title, study: true, ids: missed.slice(0, 15).map((q) => q.id) })}>Missed ({missed.length})</button>}<button className="btn sm" onClick={() => print()}>Print or save PDF</button></div>
      <div className="grid gap-4 lg:grid-cols-[1.7fr_1fr]"><div className="space-y-4">
        <Panel n="01" title="Learning objectives"><ul className="list-disc space-y-1 pl-5">{l.goals.map((g) => <li key={g}>{g}</li>)}</ul></Panel>
        <Panel n="02" title="Lesson"><div data-mark className="max-w-[66ch] space-y-3 text-[16.5px] leading-[1.65]">{l.body.map((b) => <p key={b} data-mark>{<Highlighted t={b} marks={marks} />}</p>)}</div><p className="small muted noprint mt-3">Select text to highlight it.</p>{l.photos && <div className="mt-4 grid grid-cols-2 gap-3">{l.photos.map((x) => <Photo key={x} id={x} />)}</div>}</Panel>
        <Panel n="03" title="Key facts"><ul className="list-disc space-y-2 pl-5">{l.facts.map((f) => <li key={f} data-mark><Highlighted t={f} marks={marks} /></li>)}</ul></Panel>
        <Panel n="04" title="In the field"><p>{l.example}</p></Panel>
        <Panel n="05" title="Definitions"><dl className="space-y-3">{l.defs.map(([a, b]) => <div key={a}><dt className="font-medium">{a}</dt><dd className="muted">{b}</dd></div>)}</dl></Panel>
      </div><div className="space-y-4">
        <Panel n="06" title="Completion"><div className="noprint">{steps.map(([k, t]) => <Check key={k} on={!!st.checks?.[k]} onChange={(v) => set({ checks: { ...st.checks, [k]: v } })} label={t} />)}<button className={"btn mt-3 w-full " + (st.done ? "" : "go")} onClick={() => { set({ done: !st.done }); if (!st.done) markOrder(w.today, "study"); }}>{st.done ? "Mark as not done" : "Mark lesson complete"}</button></div><ul className="print-only">{steps.map(([, t]) => <li key={t}>☐ {t}</li>)}</ul></Panel>
        <Panel n="07" title="My notes"><Commit label="Notes for this lesson" area value={st.note} onSave={(note) => set({ note })} />{!!marks.length && <div className="noprint mt-3"><div className="lab">Highlights</div>{marks.map((m) => <div key={m} className="row !min-h-11"><span className="small flex-1">{m}</span><button className="btn sm" onClick={() => set({ marks: marks.filter((x) => x !== m) })}>Remove</button></div>)}</div>}</Panel>
        <Panel n="08" title="Sources"><ul className="space-y-2 text-[14px]">{l.refs.map((r) => <li key={r}><Src url={REFS[r].url}>{REFS[r].label}</Src></li>)}</ul></Panel>
      </div></div>
      {sel && <button className="btn go fixed bottom-24 left-1/2 z-40 -translate-x-1/2 shadow-2xl lg:bottom-8" onPointerDown={(e) => { e.preventDefault(); set({ marks: [...new Set([...marks, sel])] }); getSelection()?.removeAllRanges(); setSel(""); }}>Highlight</button>}
    </article>
  );
}
export function Photo({ id, hide }: { id: string; hide?: boolean }) {
  const c = PHOTOS[id];
  // eslint-disable-next-line @next/next/no-img-element
  return <figure><img src={`/species/${id}.jpg`} alt={hide ? "Species to identify" : id.replace("-", " ")} className="max-h-[340px] w-full border border-line bg-black object-contain" loading="lazy" /><figcaption className="mt-1 text-[12.5px] text-ash">{!hide && <b className="font-medium capitalize text-bone">{id.replace("-", " ")}. </b>}Photo: {c.by}, {c.lic}, {hide ? "Wikimedia Commons" : <Src url={c.url}>Wikimedia Commons</Src>}. Cropped.</figcaption></figure>;
}
function Species({ w }: { w: Full }) {
  const ids = QUESTIONS.filter((q) => q.type === "image").map((q) => q.id);
  return <><PageHead back="study" title="Species ID" sub="Learn the marks, then test without names." /><button className="btn go mb-4 w-full sm:w-auto" onClick={() => startQuiz(w, { mode: "species", title: "Species identification", study: true, ids: [...ids].sort(() => Math.random() - 0.5) })}>Start ID drill, {ids.length} photos</button><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Object.keys(PHOTOS).map((k) => <Panel key={k}><Photo id={k} /><p className="small mt-2">{QUESTIONS.find((q) => q.img === k)!.why}</p></Panel>)}</div></>;
}
function Cards({ w, id }: { w: Full; id?: string }) {
  const l = id ? lesson(id) : undefined, [deck] = useState(() => (l ? cards(l) : LESSONS.flatMap(cards).filter((c) => w.srs.some((s) => s.id === c.id && s.due <= w.today))));
  const [i, setI] = useState(0), [up, setUp] = useState(false), c = deck[i];
  const grade = (ok: boolean) => { put<Srs>("srs", c.id, nextSrs(get<Srs>("srs", c.id), ok, w.today, "card")); setUp(false); setI(i + 1); if (i + 1 === deck.length && l) patch<LessonState>("lesson", l.id, { cards: true, checks: { ...w.lessons.find((x) => x.id === l.id)?.checks, cards: true } }); };
  return <><PageHead back={l ? "study/" + l.id : "study/review"} title="Flashcards" sub={l?.title ?? "Cards due today"} />{!c ? <Panel><p>{deck.length ? `Deck finished, ${deck.length} cards. Missed cards return tomorrow.` : "No cards due."}</p><a className="btn mt-4" href={l ? "#/study/" + l.id : "#/study"}>Back</a></Panel> : <div className="mx-auto max-w-xl"><div className="num small muted mb-2">{i + 1} of {deck.length}</div><button className="panel grid min-h-[260px] w-full place-items-center text-center text-[22px]" onClick={() => setUp(!up)} aria-live="polite"><span>{up ? c.back : c.front}<span className="small muted mt-5 block">{up ? "" : "Tap to reveal"}</span></span></button>{up ? <div className="mt-4 grid grid-cols-2 gap-3"><button className="btn min-h-14" onClick={() => grade(false)}>Missed it</button><button className="btn go min-h-14" onClick={() => grade(true)}>Knew it</button></div> : <button className="btn mt-4 min-h-14 w-full" onClick={() => setUp(true)}>Show answer</button>}</div>}</>;
}
function Weak({ w }: { w: Full }) {
  const s = catStats(w.answers), weak = weakest(w.answers);
  return <><PageHead back="study" title="Weak Points" sub="Subjects under 80% on your last 40 answers, once you have answered at least 5." />
    <Panel n="01" title="Work on these">{weak.length ? weak.map((c) => { const pool = QUESTIONS.filter((q) => q.cat === c.cat), l = LESSONS.find((x) => x.cats.includes(c.cat)); return <div key={c.cat} className="row flex-wrap"><span className="num amber w-14 text-[20px] font-semibold">{Math.round(c.acc * 100)}%</span><span className="min-w-[150px] flex-1"><span className="block font-medium">{CATS[c.cat].name}</span><span className="small muted">{c.n} recent answers</span></span><span className="flex gap-2">{l && <a className="btn sm" href={"#/study/" + l.id}>Lesson</a>}<button className="btn sm" onClick={() => startQuiz(w, { mode: "topic", title: CATS[c.cat].name, study: true, ids: pick(pool, 10, w.answers, map(w), w.today, uid()).map((q) => q.id) })}>Drill</button></span></div>; }) : <Empty>{w.answers.length < 5 ? "Answer more questions first. Nothing is guessed here." : "No subject is under 80% right now."}</Empty>}</Panel>
    <Panel n="02" title="All subjects" className="mt-4">{Object.entries(CATS).map(([k, c]) => { const x = s.find((y) => y.cat === k); return <div key={k} className="row"><span className="flex-1">{c.name}</span><span className="num small muted">{x ? `${Math.round(x.acc * 100)}% of ${x.n}` : "No answers"}</span></div>; })}</Panel></>;
}
function Review({ w }: { w: Full }) {
  const due = w.srs.filter((s) => s.due <= w.today), q = due.filter((s) => s.kind === "q" && Q.has(s.id)), c = due.filter((s) => s.kind === "card"), missed = w.srs.filter((s) => s.kind === "q" && s.wrong > 0 && s.box < 3 && Q.has(s.id));
  return <><PageHead back="study" title="Spaced review" sub="A miss comes back tomorrow. Each correct answer stretches the gap: 1, 3, 7, 16, then 35 days." /><div className="grid gap-4 md:grid-cols-3"><Panel title="Questions due"><div className="num text-[44px] font-semibold">{q.length}</div><button className="btn go mt-2 w-full" disabled={!q.length} onClick={() => startQuiz(w, { mode: "review", title: "Spaced review", study: true, ids: q.slice(0, 20).map((s) => s.id) })}>Review</button></Panel><Panel title="Cards due"><div className="num text-[44px] font-semibold">{c.length}</div><a className="btn mt-2 w-full" aria-disabled={!c.length} href={c.length ? "#/study/cards" : "#/study/review"}>Review</a></Panel><Panel title="Missed questions"><div className="num text-[44px] font-semibold">{missed.length}</div><button className="btn mt-2 w-full" disabled={!missed.length} onClick={() => startQuiz(w, { mode: "missed", title: "Missed questions", study: true, ids: missed.slice(0, 20).map((s) => s.id) })}>Retake</button></Panel></div></>;
}
const SIMS = [
  { id: "oral", t: "Georgia knowledge check", d: "40 questions, 40 minutes. Wildlife, fishing and boating knowledge for the oral panel. DNR publishes no written wildlife test.", n: 40, m: 40, f: (s: string, c: string) => s === "ga" && c !== "agency" },
  { id: "post", t: "Reading and writing fundamentals", d: "20 questions, 25 minutes. General skills to support the POST Entrance Exam. Its exact format is unverified here.", n: 20, m: 25, f: (s: string, c: string) => (s === "read" && c !== "memory") || s === "write" },
  { id: "atf", t: "ATF-style three-part practice", d: "30 questions, 45 minutes. Verbal, quantitative and investigative reasoning, the three parts ATF publishes. Length and timing are ours.", n: 30, m: 45, f: (s: string, c: string) => ["read", "math", "logic", "induct", "crit", "numer", "detail"].includes(c) },
  { id: "fed", t: "Federal reasoning and judgment", d: "30 questions, 40 minutes. General competencies for FBI and Marshals assessments. Not a copy of either.", n: 30, m: 40, f: (s: string) => ["reason", "judge", "ethics", "read", "math"].includes(s) },
] as const;
function Exams({ w }: { w: Full }) {
  const done = all<Quiz>("quiz").filter((q) => q.finishedAt).sort((a, b) => b.finishedAt! - a.finishedAt!);
  const [timed, setTimed] = useState(true);
  return <><PageHead back="study" title="Exam simulator" sub="Independent practice material. Original questions based on public competencies." /><div className="mb-4 max-w-md"><Check on={timed} onChange={setTimed} label="Timed" detail="Off: no clock, and each answer is explained as you go" /></div>
    <div className="grid gap-4 md:grid-cols-2">{SIMS.map((s, i) => { const pool = QUESTIONS.filter((q) => s.f(q.subject, q.cat) && q.type !== "written"), n = Math.min(s.n, pool.length); return <Panel key={s.id} n={"0" + (i + 1)} title={s.t}><p className="muted mb-3">{s.d}</p><button className="btn go w-full" onClick={() => startQuiz(w, { mode: "exam:" + s.id, title: s.t, ids: pick(pool, n, w.answers, map(w), w.today, uid()).map((q) => q.id), study: !timed, limitSec: timed ? s.m * 60 : undefined })}>Start {n} questions</button></Panel>; })}</div>
    <Panel n="05" title="By topic" className="mt-4"><div className="flex flex-wrap gap-2">{Object.entries(CATS).map(([k, c]) => { const pool = QUESTIONS.filter((q) => q.cat === k); return <button key={k} className="btn sm" onClick={() => startQuiz(w, { mode: "topic", title: c.name, study: !timed, limitSec: timed ? Math.min(10, pool.length) * 60 : undefined, ids: pick(pool, 10, w.answers, map(w), w.today, uid()).map((q) => q.id) })}>{c.name} ({pool.length})</button>; })}<button className="btn sm" onClick={() => startQuiz(w, { mode: "written", title: "Short written responses", study: true, ids: QUESTIONS.filter((q) => q.type === "written").map((q) => q.id) })}>Written responses (4)</button></div></Panel>
    <Panel n="06" title="Past results" className="mt-4">{done.length ? done.slice(0, 40).map((q) => <a key={q.id} className="row" href={"#/exam/" + q.id}><span className="ttl flex-1">{q.title}<span className="small muted block">{pretty(q.day)}</span></span><span className="num font-semibold">{q.graded ? `${Math.round((q.score! / q.graded) * 100)}%` : "Self-graded"}</span></a>) : <p className="muted">No finished quizzes yet.</p>}</Panel></>;
}
function Notes({ w }: { w: Full }) {
  const L = w.lessons.filter((l) => l.bookmark || l.note || l.marks?.length);
  return <><PageHead back="study" title="Notes and bookmarks" />{L.length ? L.map((s) => { const l = lesson(s.id); return l && <Panel key={s.id} title={l.title} className="mb-4" right={<a className="btn sm" href={"#/study/" + l.id}>Open</a>}>{s.note && <p className="whitespace-pre-wrap">{s.note}</p>}{s.marks?.map((m) => <p key={m} className="mt-2"><mark>{m}</mark></p>)}{!s.note && !s.marks?.length && <p className="muted">Bookmarked</p>}</Panel>; }) : <Panel><Empty go="study" label="Open the library">Nothing saved yet. Bookmark a lesson, highlight a line or write a note.</Empty></Panel>}</>;
}
function Schedule({ w }: { w: Full }) {
  const left = queue.filter((l) => !w.lessons.find((x) => x.id === l.id)?.done), ex = examDate(w.profile), days = Math.max(1, diffDays(w.today, ex) - 10), gap = Math.max(1, Math.floor(days / Math.max(1, left.length)));
  return <><PageHead back="study" title="Study schedule" sub={`${left.length} lessons left, one every ${gap === 1 ? "day" : gap + " days"}, finishing before the last ten days ahead of ${pretty(ex)}. Those are for review.`} /><Panel>{left.map((l, i) => <a key={l.id} className="row" href={"#/study/" + l.id}><span className="num w-24 flex-none text-ash">{pretty(addDays(w.today, Math.min(days, i * gap)), { weekday: "short", month: "short", day: "numeric" })}</span><span className="ttl flex-1">{l.title}</span><span className="num small muted">{l.min}m</span></a>)}</Panel></>;
}
