"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { get, put } from "@/lib/store";
import { Area, Bar, PageHead, Panel, Src } from "./ui";
import { go, logStudy, markOrder, useNow, useWorld } from "./world";
import { CATS, PASSAGES, Q, type Question } from "@/lib/content/questions";
import { nextSrs } from "@/lib/coach";
import { clock, pretty } from "@/lib/dates";
import { AGENCIES } from "@/lib/content/agencies";
import type { Answer, Quiz, Srs } from "@/lib/types";
import { Photo, startQuiz } from "./study";

/** Choice answers store the original index, so 0 is always the right one whatever order was shown. */
export function isRight(q: Question, a: Quiz["answers"][string] | undefined): boolean | null {
  if (q.type === "written") return typeof a === "number" ? a === 1 : null;
  if (a === undefined) return false;
  if (q.type === "match") return Array.isArray(a) && a.length === q.pairs!.length && a.every((v, i) => q.pairs![v]?.[1] === q.pairs![i][1]);
  return a === 0;
}
export function gradeQuiz(z: Quiz) { let score = 0, graded = 0; for (const id of z.qids) { const q = Q.get(id); if (!q) continue; const r = isRight(q, z.answers[id]); if (r === null) continue; graded++; if (r) score++; } return { score, graded }; }
export function Exam({ id }: { id: string }) {
  const w = useWorld(), z = get<Quiz>("quiz", id);
  if (!z) return <Panel title="Quiz not found"><a className="btn" href="#/study">Back to Study</a></Panel>;
  return z.finishedAt ? <Result id={id} z={z} w={w} /> : <Run key={id} id={id} z={z} w={w} />;
}
function Run({ id, z, w }: { id: string; z: Quiz; w: ReturnType<typeof useWorld> }) {
  const now = useNow(1000), t0 = useRef(0), [show, setShow] = useState(false), [grid, setGrid] = useState(false), over = useRef(false);
  const spent = z.elapsed + (t0.current ? Math.max(0, now - t0.current) / 1000 : 0), q = Q.get(z.qids[z.i])!, ans = z.answers[q.id];
  const save = useCallback((x: Partial<Quiz>) => { const c = get<Quiz>("quiz", id); if (!c || c.finishedAt) return; const t = Date.now(), e = c.elapsed + (t0.current ? (t - t0.current) / 1000 : 0); t0.current = t; put<Quiz>("quiz", id, { ...c, elapsed: e, ...x }); }, [id]);
  useEffect(() => { t0.current = Date.now(); const h = () => { if (document.visibilityState === "hidden") save({}); }; document.addEventListener("visibilitychange", h); return () => { save({}); t0.current = 0; document.removeEventListener("visibilitychange", h); }; }, [save]);
  const finish = useCallback(() => {
    if (over.current) return; over.current = true; save({});
    const c = get<Quiz>("quiz", id)!; const r = gradeQuiz(c);
    c.qids.forEach((qid, n) => { const x = Q.get(qid)!, ok = isRight(x, c.answers[qid]); if (ok === null || (c.answers[qid] === undefined && !c.limitSec)) return; put<Answer>("answer", `${id}:${n}`, { qid, ok, cat: x.cat, tags: [], at: Date.now(), day: w.today, quiz: id }); put<Srs>("srs", qid, nextSrs(get<Srs>("srs", qid), ok, w.today, "q")); });
    put<Quiz>("quiz", id, { ...c, ...r, finishedAt: Date.now() }); logStudy(w.today, Math.min(c.elapsed / 60, 90), "Quiz"); if (c.mode.startsWith("daily") || c.qids.length >= 5) markOrder(w.today, "quiz"); scrollTo(0, 0);
  }, [id, save, w.today]);
  useEffect(() => { if (z.limitSec && spent >= z.limitSec) finish(); }, [spent, z.limitSec, finish]);
  const answer = (a: Quiz["answers"][string]) => { if (z.study && ans !== undefined && q.type !== "written" && q.type !== "match") return; save({ answers: { ...z.answers, [q.id]: a } }); };
  const n = z.qids.filter((k) => z.answers[k] !== undefined).length, reveal = z.study && ans !== undefined && (q.type !== "match" || show) && q.type !== "written", move = (i: number) => { save({ i }); setShow(false); setGrid(false); scrollTo(0, 0); };
  const end = () => { const un = z.qids.length - n; if (!un || confirm(`${un} unanswered. Finish anyway?`)) finish(); };
  return (
    <>
      <div className="mb-3 flex items-center justify-between gap-3"><a href="#/study" className="btn sm">Save and exit</a><div className="num text-right text-[17px] font-semibold" role="timer">{z.limitSec ? clock(Math.max(0, z.limitSec - spent)) : clock(spent)}<div className="text-[12.5px] font-normal text-ash">{z.limitSec ? "left" : "elapsed"}</div></div></div>
      <Bar label="Progress" value={n} max={z.qids.length} />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><button className="num min-h-11 text-[15px] text-ash underline decoration-edge underline-offset-4" onClick={() => setGrid(!grid)} aria-expanded={grid}>Question {z.i + 1} of {z.qids.length}</button><button className={"btn sm " + (z.flags.includes(q.id) ? "on" : "")} aria-pressed={z.flags.includes(q.id)} onClick={() => save({ flags: z.flags.includes(q.id) ? z.flags.filter((f) => f !== q.id) : [...z.flags, q.id] })}>{z.flags.includes(q.id) ? "Flagged" : "Flag for review"}</button></div>
      {grid && <div className="mb-3 grid grid-cols-8 gap-1.5 sm:grid-cols-12">{z.qids.map((k, i) => <button key={k} className={"btn sm num !px-0 " + (i === z.i ? "on" : "")} onClick={() => move(i)} aria-label={`Question ${i + 1}${z.flags.includes(k) ? ", flagged" : ""}${z.answers[k] !== undefined ? ", answered" : ""}`}><span className={z.answers[k] !== undefined ? "" : "text-steel"}>{i + 1}{z.flags.includes(k) ? "*" : ""}</span></button>)}</div>}
      <Panel className="mt-1"><div className="mb-3 flex flex-wrap gap-2"><span className="tag">{CATS[q.cat].name}</span><span className="tag">Level {q.diff}</span>{q.ref.season && <span className="tag">2026–27 season</span>}</div>
        {q.passage && (q.cat === "memory" ? <Memory key={q.id} id={q.passage} /> : <blockquote className="mb-4 max-h-[46vh] overflow-y-auto border-l-2 border-ranger pl-4 leading-relaxed"><b>{PASSAGES[q.passage].title}</b><br />{PASSAGES[q.passage].text}</blockquote>)}
        {q.img && <div className="mb-4"><Photo id={q.img} hide /></div>}
        <h1 className="!font-body text-[20px] !font-medium !normal-case !leading-snug !tracking-normal">{q.q}</h1>
        <div className="mt-4">{q.type === "match" ? <Match q={q} order={z.order[z.i]} value={(ans as number[]) ?? []} set={(v) => answer(v)} locked={reveal} /> : q.type === "written" ? <Written key={q.id} q={q} value={ans} text={z.answers[q.id + ":text"] as string | undefined} set={answer} keep={(t) => save({ answers: { ...z.answers, [q.id]: 2, [q.id + ":text"]: t } })} /> : <div role="radiogroup" aria-label="Answers" className="space-y-2.5">{z.order[z.i].map((c, i) => { const on = ans === c, good = reveal && c === 0, bad = reveal && on && c !== 0; return <button key={c} role="radio" aria-checked={on} onClick={() => answer(c)} className={`flex min-h-[54px] w-full items-center gap-3 border px-4 py-3 text-left ${good ? "border-moss bg-[#161d14]" : bad ? "border-alert bg-[#1f1310]" : on ? "border-amber bg-[#1f1b10]" : "border-edge bg-coal hover:border-ranger"}`}><span className="num flex-none text-ash">{"ABCD"[i]}</span><span className="flex-1">{q.choices[c]}</span>{(good || bad) && <span className={"small " + (good ? "good" : "alertx")}>{good ? "Correct" : "Your answer"}</span>}</button>; })}</div>}</div>
        {z.study && q.type === "match" && !show && <button className="btn mt-4 w-full" disabled={((ans as number[]) ?? []).filter((x) => x >= 0).length < q.pairs!.length} onClick={() => setShow(true)}>Check</button>}
        {reveal && <Explain q={q} ok={!!isRight(q, ans)} />}
      </Panel>
      <div className="mt-4 grid grid-cols-2 gap-3"><button className="btn" disabled={!z.i} onClick={() => move(z.i - 1)}>Previous</button>{z.i < z.qids.length - 1 ? <button className="btn go" onClick={() => move(z.i + 1)}>Next</button> : <button className="btn go" onClick={end}>Finish</button>}</div>{z.i < z.qids.length - 1 && n > 0 && <button className="btn sm mt-3 w-full" onClick={end}>Finish now</button>}
      <p className="small muted mt-4">Independent practice material. Not an official or leaked test item.</p>
    </>
  );
}
function Memory({ id }: { id: string }) {
  const [end, setEnd] = useState<number | null>(null), now = useNow(250), left = end ? Math.max(0, Math.ceil((end - now) / 1000)) : 60;
  if (end && !left) return <p className="muted mb-4 border-l-2 border-ranger pl-4">Time is up. Answer from memory.</p>;
  return <div className="mb-4 border-l-2 border-ranger pl-4">{end ? <><b className="num amber">{left} s</b><p className="mt-1 leading-relaxed">{PASSAGES[id].text.replace("Study this for 60 seconds, then answer from memory. ", "")}</p></> : <><p>Read a scene for 60 seconds. It then disappears.</p><div className="mt-2 flex gap-2"><button className="btn sm" onClick={() => setEnd(Date.now() + 60_000)}>Show the scene</button><button className="btn sm" onClick={() => setEnd(1)}>Already read it</button></div></>}</div>;
}
function Match({ q, order, value, set, locked }: { q: Question; order: number[]; value: number[]; set: (v: number[]) => void; locked: boolean }) {
  const v = q.pairs!.map((_, i) => value[i] ?? -1), opts = [...new Map(order.map((o) => [q.pairs![o][1], o])).entries()];
  return <div className="space-y-3">{q.pairs!.map(([a], i) => <label key={a} className="grid grid-cols-2 items-center gap-3"><span>{a}</span><select className="field" disabled={locked} value={v[i]} onChange={(e) => { const n = [...v]; n[i] = Number(e.target.value); set(n); }}><option value={-1}>Choose</option>{opts.map(([t, o]) => <option key={t} value={o}>{t}</option>)}</select></label>)}</div>;
}
function Written({ q, value, text, set, keep }: { q: Question; value: Quiz["answers"][string] | undefined; text?: string; set: (v: number) => void; keep: (t: string) => void }) {
  const [t, setT] = useState(text ?? ""), [done, setDone] = useState(typeof value === "number"), words = t.trim() ? t.trim().split(/\s+/).length : 0;
  return <><Area label="Your response" rows={7} value={t} onChange={(e) => setT(e.target.value)} disabled={done} /><div className="num small muted mt-1">{words} words</div>{!done ? <button className="btn mt-3 w-full" disabled={words < 8} onClick={() => { keep(t); setDone(true); }}>Compare with the checklist</button> : <div className="mt-4 border-l-2 border-amber pl-4"><p>{q.why}</p><p className="mt-3 font-medium">Did yours cover it? Grade honestly.</p><div className="mt-2 flex gap-2"><button className={"btn sm " + (value === 1 ? "on" : "")} onClick={() => set(1)}>Yes</button><button className={"btn sm " + (value === 2 ? "on" : "")} onClick={() => set(2)}>Not yet</button></div></div>}</>;
}
export function Explain({ q, ok }: { q: Question; ok: boolean }) {
  const ag = AGENCIES.filter((a) => a.subjects.includes(q.subject) && (q.subject !== "federal" || a.id === q.cat)).map((a) => a.short).join(", ");
  return <div className="mt-4 border-t border-line pt-4" role="status"><p className={"font-medium " + (ok ? "good" : "alertx")}>{ok ? "Correct" : q.type === "match" ? "Not all matched" : "Incorrect"}</p>{q.type === "match" && <p className="num small mt-1">{q.pairs!.map((p) => p.join(": ")).join(" | ")}</p>}<p className="mt-1">{q.why}</p>{["judge", "ethics"].includes(q.subject) && <p className="small muted mt-1">Best practice answer. Agencies score judgment items their own way.</p>}<p className="small muted mt-2">Source: <Src url={q.ref.url}>{q.ref.label}</Src>{q.ref.season ? `. ${q.ref.season}` : ""}. Reviewed {pretty(q.reviewed)}. Supports: {ag || "general"}.</p></div>;
}
function Result({ id, z, w }: { id: string; z: Quiz; w: ReturnType<typeof useWorld> }) {
  const miss = z.qids.filter((k) => Q.has(k) && isRight(Q.get(k)!, z.answers[k]) === false), by = new Map<string, [number, number]>();
  z.qids.forEach((k) => { const q = Q.get(k); if (!q) return; const r = isRight(q, z.answers[k]); if (r === null) return; const c = by.get(q.cat) ?? [0, 0]; by.set(q.cat, [c[0] + (r ? 1 : 0), c[1] + 1]); });
  void id;
  return <><PageHead back="study" title={z.title} sub={`${pretty(z.day)}, ${clock(z.elapsed)}${z.limitSec ? ` of ${clock(z.limitSec)}` : ""}. Independent practice, not a predictor of any official score.`} />
    <div className="grid gap-4 md:grid-cols-2"><Panel n="01" title="Score" className="hot"><div className="num text-[64px] font-semibold leading-none">{z.graded ? Math.round((z.score! / z.graded) * 100) + "%" : "–"}</div><p className="muted mt-1">{z.score} of {z.graded} correct</p><div className="mt-4 flex flex-wrap gap-2">{!!miss.length && <button className="btn go" onClick={() => startQuiz(w, { mode: "missed", title: "Missed: " + z.title.replace(/^(Missed: )+/, ""), ids: miss, study: true })}>Retake {miss.length} missed</button>}<button className="btn" onClick={() => go("study")}>Done</button></div></Panel><Panel n="02" title="By subject">{[...by].map(([c, [a, b]]) => <div key={c} className="py-2"><div className="mb-1 flex justify-between"><span>{CATS[c].name}</span><span className="num">{a}/{b}</span></div><Bar label={CATS[c].name} value={a} max={b} /></div>)}</Panel></div>
    <Panel n="03" title="Review" className="mt-4">{z.qids.map((k, n) => { const q = Q.get(k); if (!q) return null; const r = isRight(q, z.answers[k]), a = z.answers[k]; return <details key={k} className="border-t border-line first:border-t-0"><summary className="flex min-h-12 cursor-pointer items-start gap-3 py-3"><span className="dot mt-2" style={{ background: r === null ? "#89938c" : r ? "#9db188" : "#c4553f" }} /><span><span className="num text-ash">{n + 1}. </span>{q.q}<span className="sr-only">{r ? " Correct" : " Incorrect"}</span></span></summary><div className="pb-4 pl-5">{typeof z.answers[k + ":text"] === "string" && <p className="whitespace-pre-wrap border-l-2 border-edge pl-3">{z.answers[k + ":text"] as string}</p>}{q.choices.length > 0 && <><p>Answer: <b>{q.choices[0]}</b></p>{!r && <p className="muted">You: {typeof a === "number" ? q.choices[a] : "No answer"}</p>}</>}<Explain q={q} ok={!!r} /></div></details>; })}</Panel></>;
}
