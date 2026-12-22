"use client";
import { Bar, Panel, Ring, Stat } from "./ui";
import { useNow, useWorld, weights } from "./world";
import { TZ, ageOn, diffDays, pretty, weekStart } from "@/lib/dates";
import { PHASES, buildWorkout, phaseOn, recoveryState, weekLayout } from "@/lib/training";
import { academic, admin, dayPct, dayTasks, examDate, interviewScore, physical, streaks } from "@/lib/readiness";
import { AGENCIES } from "@/lib/content/agencies";
import { EVENTS, show, type EventId } from "@/lib/standards";
import { best } from "@/lib/training";
import { coach, nextAction } from "@/lib/coach";
import { nextLesson } from "./study";
import { all } from "@/lib/store";
import type { ActiveWorkout, Quiz } from "@/lib/types";

const LINES = ["Do the work in front of you.", "Train the event you avoid.", "Slow is acceptable. Absent is not.", "Leave today with one thing proven.", "Standards do not move. You do.", "Your family is why. Your discipline is how.", "Finish the small task before the big plan."];
export function Command() {
  const w = useWorld(), now = useNow(), p = w.profile, t = w.today;
  const start = p.programStart!, ex = examDate(p), wo = buildWorkout(t, w.inputs(t));
  const done = w.logs.find((l) => l.day === t), active = all<ActiveWorkout>("active")[0];
  const wt = weights(w.checkins, t), cur = wt.last?.weight ?? p.startWeight, goal = p.targetWeight;
  const wk = weekStart(t), planned = weekLayout(p, t).filter((d) => d.kind !== "rest").length, did = new Set(w.logs.filter((l) => l.day >= wk && l.kind !== "rest").map((l) => l.day)).size;
  const les = nextLesson(w), lesDone = w.lessons.filter((l) => l.done).length, quiz = all<Quiz>("quiz").find((q) => q.day === t && q.mode.startsWith("daily") && q.finishedAt);
  const st = streaks(w), order = w.orders.find((o) => o.id === t), ids = dayTasks(p, order, t), rec = recoveryState(w.checkin, w.logs, t);
  const adv = coach(w, w.checkin, w.srs).slice(0, 3), up = w.events.filter((e) => !e.done && e.date >= t).slice(0, 4);
  const prs = (Object.keys(EVENTS) as EventId[]).map((e) => [e, best(w.perf, e)] as const).filter(([, b]) => b);
  const examLeft = p.confirmedExam ? diffDays(t, p.confirmedExam) : null;
  const time = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).format(now);
  const tasks = AGENCIES.map((a) => ({ a, n: nextAction(w, a.id) }));
  return (
    <>
      <section className="scan relative -mx-4 mb-4 border-b border-line px-4 pb-5 lg:mx-0 lg:border lg:bg-coal lg:p-6">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div className="min-w-0"><h1 className="text-[42px] leading-[.95] sm:text-[62px]">{p.name}</h1><div className="head mt-1 text-[20px] font-medium tracking-[.06em] text-moss">Selection preparation 2027</div>
            <div className="num mt-3 text-[14px] text-ash"><span className="text-bone">{pretty(t, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</span><br />{time} Eastern, age {ageOn(p.dob, t)}</div></div>
          <div className="flex gap-7"><div><div className="num text-[56px] font-semibold leading-none text-amber sm:text-[72px]">{Math.max(0, diffDays(t, p.trainingTarget))}</div><div className="small muted">days to training target<br />{pretty(p.trainingTarget)}, set by you</div></div>
            <div className="border-l border-line pl-7"><div className="num text-[56px] font-semibold leading-none sm:text-[72px]">{examLeft === null ? "–" : Math.max(0, examLeft)}</div><div className="small muted">days to confirmed exam<br />{examLeft === null ? <a className="src" href="#/settings">No date confirmed</a> : pretty(p.confirmedExam!)}</div></div></div>
        </div>
        {!p.confirmedExam && p.windowStart && p.windowEnd && <p className="small muted mt-3">Expected test window {pretty(p.windowStart, { month: "short", day: "numeric" })} to {pretty(p.windowEnd)}. This is an estimate, not an official date.</p>}
        <div className="mt-4 flex flex-wrap items-center gap-2"><span className="tag"><span className="dot" style={{ background: "#d7a84a" }} />Phase {phaseOn(t, start, ex)}: {PHASES[phaseOn(t, start, ex)]}</span><span className="small text-ash">{LINES[diffDays("2026-01-01", t) % LINES.length]}</span></div>
      </section>
      {active && <a href="#/live" className="btn go mb-4 w-full">Resume workout in progress</a>}
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel n="01" title="Today’s orders" className="hot lg:col-span-2" right={<a className="btn sm" href="#/orders">All</a>}>
          <a className="row" href="#/train"><span className="min-w-0 flex-1"><span className="ttl block font-medium">{done ? "Done: " + done.title : wo.title}</span><span className="small muted">{done ? `${Math.round(done.activeSec / 60)} min logged${done.rpe ? `, effort ${done.rpe}/10` : ""}` : `${wo.minutes} min at ${p.workoutTime}, difficulty ${wo.difficulty}/5`}</span></span><Mark on={!!done} /></a>
          <a className="row" href={"#/study/" + les.id}><span className="min-w-0 flex-1"><span className="ttl block font-medium">Study: {les.title}</span><span className="small muted">{les.min} min, {lesDone} of {w.lessonIndex.length} lessons done</span></span><Mark on={w.study.some((s) => s.day === t && s.topic !== "Quiz")} /></a>
          <a className="row" href="#/study"><span className="min-w-0 flex-1"><span className="ttl block font-medium">Daily quiz</span><span className="small muted">{quiz ? `${quiz.score} of ${quiz.graded} correct` : "5 or 10 questions, weak areas first"}</span></span><Mark on={!!quiz} /></a>
          <a className="row" href="#/agencies/gadnr"><span className="min-w-0 flex-1"><span className="ttl block font-medium">Application: {tasks[0].n}</span><span className="small muted">Georgia Game Warden, priority 1</span></span></a>
          <div className="mt-3"><div className="small muted mb-1 flex justify-between"><span>Orders complete</span><span className="num">{order?.exempt ? "Exempt day" : dayPct(order, ids) + "%"}</span></div><Bar label="Orders complete" value={dayPct(order, ids)} /></div>
        </Panel>
        <Panel n="02" title="Recovery" right={<a className="btn sm" href="#/recovery">{w.checkin ? "Edit" : "Check in"}</a>}>
          <div className="flex items-center gap-2 font-medium"><span className="dot" style={{ background: !w.checkin ? "#89938c" : rec.state === "go" ? "#9db188" : rec.state === "reduce" ? "#d7a84a" : "#c4553f" }} />{!w.checkin ? "No check-in yet today" : rec.state === "go" ? "Clear to train as planned" : rec.state === "reduce" ? "Train lighter today" : "Rest today"}</div>
          <p className="small muted mt-1">{w.checkin ? rec.why.join(" ") || "Nothing in today’s entry calls for a change." : "Two minutes after waking. It sets today’s training load."}</p>
          <div className="mt-4 grid grid-cols-2 gap-4"><Stat label="Weight" value={cur ?? "–"} unit={cur ? "lb" : ""} note={wt.last ? pretty(wt.last.id, { month: "short", day: "numeric" }) : "Starting entry"} /><Stat label="To goal" value={cur && goal ? Math.max(0, Math.round((cur - goal) * 10) / 10) : "–"} unit="lb" note={goal ? `Goal ${goal}` : "Set a goal"} /></div>
        </Panel>
        <Panel n="03" title="This week"><div className="grid grid-cols-2 gap-4"><Stat label="Training" value={`${did}/${planned}`} note="sessions" /><Stat label="Study" value={Math.round(w.study.filter((s) => s.day >= wk).reduce((a, s) => a + s.min, 0))} unit="min" note={`${lesDone} lessons done`} /><Stat label="Current streak" value={st.current} unit={st.current === 1 ? "day" : "days"} /><Stat label="Longest" value={st.longest} unit={st.longest === 1 ? "day" : "days"} /></div></Panel>
        <Panel n="04" title="The Coach" className="lg:col-span-2" right={<a className="btn sm" href="#/coach">All</a>}>{adv.map((a) => <a key={a.id} href={"#/" + (a.go ?? "coach")} className="row !items-start"><span className="dot mt-2" style={{ background: a.tone === "good" ? "#9db188" : a.tone === "warn" ? "#c4553f" : "#d7a84a" }} /><span><span className="ttl block font-medium">{a.title}</span><span className="small muted">{a.body}</span></span></a>)}</Panel>
      </div>
      <h2 className="mb-3 mt-7 text-[25px]">Agency readiness</h2>
      <div className="grid gap-4 md:grid-cols-2">{AGENCIES.map((a) => {
        const s = w.agencies[a.id], ph = physical(w, a.id), ac = academic(w, a.id), iv = interviewScore(w, a.id), ad = admin(w, a.id);
        const stage = s?.status || a.stages.findLast((x) => s?.stages?.[x.id]?.state === "done")?.label || "Not started";
        const ms = w.events.find((e) => e.agency === a.id && !e.done && e.date >= t);
        return <a key={a.id} href={"#/agencies/" + a.id} className="panel group block hover:border-ranger">
          <div className="flex items-start justify-between gap-3"><h3 className="text-[24px]"><span className="num mr-2 text-[14px] font-medium text-ranger">{a.n}</span>{a.name}</h3><span className="tag text-right">{stage}</span></div>
          <div className="mt-3 flex items-start gap-4"><Ring value={ph.value} label="Physical" sub={ph.label} /></div>
          <dl className="mt-3 grid grid-cols-3 gap-3 border-t border-line pt-3">{([["Academic", ac], ["Interview", iv], ["Admin", ad]] as const).map(([k, x]) => <div key={k}><dt className="small muted">{k}</dt><dd className="num text-[19px] font-semibold">{x.value === null ? "–" : x.value + "%"}</dd><dd className="text-[12.5px] leading-snug text-ash">{x.label}</dd></div>)}</dl>
          <div className="mt-3 border-t border-line pt-3"><div className="small muted">Next action</div><div className="font-medium group-hover:text-amber">{nextAction(w, a.id)}</div><div className="small muted mt-1">{ms ? `${ms.title}: ${diffDays(t, ms.date)} days` : a.id === "gadnr" ? `Training target: ${Math.max(0, diffDays(t, ex))} days` : "No milestone date entered"}</div></div>
        </a>; })}</div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel n="05" title="Personal records">{prs.length ? <table className="t"><tbody>{prs.map(([e, b]) => <tr key={e}><td>{EVENTS[e].name}</td><td className="num font-semibold">{show(e, b!.value)}</td><td className="small muted">{pretty(b!.date, { month: "short", day: "numeric" })}</td></tr>)}</tbody></table> : <><p className="muted">Baseline required. No results logged.</p><a className="btn sm mt-3" href="#/train/tests">Open assessments</a></>}</Panel>
        <Panel n="06" title="Upcoming deadlines" right={<a className="btn sm" href="#/agencies/calendar">Add</a>}>{up.length ? up.map((e) => <div key={e.id} className="row"><span className="num w-14 flex-none text-[19px] font-semibold text-amber">{diffDays(t, e.date)}d</span><span><span className="block font-medium">{e.title}</span><span className="small muted">{pretty(e.date)}{e.time ? `, ${e.time}` : ""}</span></span></div>) : <p className="muted">No deadlines entered. Add recruiter calls, test dates and document due dates.</p>}</Panel>
      </div>
    </>
  );
}
const Mark = ({ on }: { on: boolean }) => <span className="box" style={on ? { background: "#d7a84a", borderColor: "#d7a84a" } : undefined} role="img" aria-label={on ? "Done" : "Not done"}>{on && <svg width="16" height="16" viewBox="0 0 16 16"><path d="m2.500 8.500 3.500 3.500 7.500-8" fill="none" stroke="currentColor" strokeWidth="2.500" /></svg>}</span>;
