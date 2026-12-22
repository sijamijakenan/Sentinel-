"use client";
import { useCallback, useEffect, useState } from "react";
import { init, sync, syncInfo, useData } from "@/lib/store";
import { Backdrop, Insignia } from "./ui";
import { Gate } from "./gate";
import { profileOf } from "./world";
import { Onboarding } from "./onboarding";
import { Command } from "./command";
import { Train } from "./train";
import { Live } from "./live";
import { Study } from "./study";
import { Exam } from "./exam";
import { Agencies } from "./agencies";
import { More, CoachView, OrdersView, RecoveryView } from "./daily";
import { Analytics } from "./analytics";
import { Interview } from "./interview";
import { Settings } from "./settings";

const NAV: [string, string, string][] = [["command", "Command", "M12 2 21 7v10l-9 5-9-5V7Zm0 6v8M8 12h8"], ["train", "Train", "M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12"], ["study", "Study", "M4 4h7a2 2 0 0 1 1 2 2 2 0 0 1 1-2h7v15h-7a2 2 0 0 0-1 2 2 2 0 0 0-1-2H4Zm8 2v15"], ["agencies", "Agencies", "M12 2 20 5v6c0 5-3.500 9-8 11-4.500-2-8-6-8-11V5Zm-4 9 4-4 4 4M8 16l4-4 4 4"], ["more", "More", "M4 6h16M4 12h16M4 18h16"]];
const HOME: Record<string, string> = { coach: "more", orders: "more", recovery: "more", analytics: "more", interview: "more", settings: "more", exam: "study", live: "train" };
function useRoute() {
  const read = () => (typeof location === "undefined" ? "" : decodeURIComponent(location.hash.replace(/^#\/?/, ""))) || "command";
  const [r, set] = useState(read);
  useEffect(() => { const f = () => { set(read()); scrollTo(0, 0); }; addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  return r.split("/");
}
type S = "boot" | "setup" | "login" | "in" | "down";
export default function App() {
  const [s, setS] = useState<S>("boot");
  const check = useCallback(async () => {
    await init();
    const local = !!profileOf().name;
    try {
      const r = await fetch("/api/session", { cache: "no-store", signal: AbortSignal.timeout(8000) });
      if (!r.ok) throw new Error("server");
      const j = (await r.json()) as { needsSetup: boolean; signedIn: boolean };
      if (j.signedIn) { if (!local) await sync(); else void sync(); setS("in"); } else setS(j.needsSetup ? "setup" : "login");
    } catch { setS(local ? "in" : "down"); }
  }, []);
  useEffect(() => { void check(); if ("serviceWorker" in navigator && location.hostname !== "dev.local" && process.env.NODE_ENV === "production") navigator.serviceWorker.register("/sw.js").catch(() => {}); }, [check]);
  if (s === "boot") return <><Backdrop /><div className="grid min-h-dvh place-items-center"><div className="flex flex-col items-center gap-4"><Insignia size={88} /><div className="head text-[34px] tracking-[.16em]">Sentinel</div></div></div></>;
  if (s === "down") return <><Backdrop /><main className="mx-auto grid min-h-dvh max-w-md place-items-center px-5"><div className="panel"><h1 className="text-[30px]">Cannot reach the server</h1><p className="mt-2">You may be offline, or the database is not connected. If you just deployed, check DATABASE_URL and DATABASE_CA_CERT in your hosting settings.</p><button className="btn go mt-4 w-full" onClick={() => { setS("boot"); void check(); }}>Try again</button></div></main></>;
  if (s !== "in") return <><Backdrop /><Gate mode={s} done={check} /></>;
  return <Shell />;
}
function SyncDot() {
  useData();
  const i = syncInfo();
  const [c, t] = i.status === "offline" ? ["#d7a84a", `Offline, ${i.pending} saved here`] : i.status === "error" ? ["#c4553f", `Sync failed, ${i.pending} waiting`] : i.status === "signedout" ? ["#c4553f", "Signed out"] : i.pending ? ["#d7a84a", "Saving"] : ["#718160", "Synced"];
  return <button className="flex min-h-11 items-center gap-2 text-[13px] text-ash" onClick={() => (i.status === "signedout" ? location.reload() : void sync())} aria-live="polite"><span className="dot" style={{ background: c }} />{t}</button>;
}
function Shell() {
  useData();
  const [a, ...rest] = useRoute(), p = profileOf();
  if (!p.onboarded) return <><Backdrop /><Onboarding /></>;
  if (a === "live") return <Live arg={rest} />;
  const cur = HOME[a] ?? a;
  const view = a === "train" ? <Train arg={rest} /> : a === "study" ? <Study arg={rest} /> : a === "exam" ? <Exam id={rest[0]} /> : a === "agencies" ? <Agencies arg={rest} /> : a === "more" ? <More /> : a === "coach" ? <CoachView /> : a === "orders" ? <OrdersView day={rest[0]} /> : a === "recovery" ? <RecoveryView /> : a === "analytics" ? <Analytics /> : a === "interview" ? <Interview arg={rest} /> : a === "settings" ? <Settings /> : <Command />;
  return (
    <>
      <Backdrop />
      <a href="#main" className="btn go sr-only !absolute left-2 top-2 z-50 focus:not-sr-only" onClick={(e) => { e.preventDefault(); document.getElementById("main")?.focus(); }}>Skip to content</a>
      <header className="top sticky top-0 z-20 border-b border-line bg-ink/95 pt-[env(safe-area-inset-top)] lg:pl-[208px]">
        <div className="mx-auto flex h-13 max-w-6xl items-center justify-between px-4"><a href="#/command" className="flex min-h-11 items-center gap-2.5 lg:invisible"><Insignia size={28} /><span className="head text-[21px] tracking-[.14em]">Sentinel</span></a><SyncDot /></div>
      </header>
      <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-30 border-t border-edge bg-coal pb-[env(safe-area-inset-bottom)] lg:inset-y-0 lg:right-auto lg:w-[208px] lg:border-r lg:border-t-0">
        <div className="hidden items-center gap-3 px-5 pb-7 pt-5 lg:flex"><Insignia size={36} /><span className="head text-[25px] tracking-[.12em]">Sentinel</span></div>
        <ul className="grid grid-cols-5 lg:grid-cols-1">{NAV.map(([id, label, d]) => <li key={id}><a href={"#/" + id} aria-current={cur === id ? "page" : undefined} className={`flex min-h-[58px] flex-col items-center justify-center gap-1 border-t-2 text-[12px] lg:min-h-[50px] lg:flex-row lg:justify-start lg:gap-3 lg:border-l-2 lg:border-t-0 lg:px-5 lg:text-[16px] ${cur === id ? "border-amber text-bone lg:bg-graphite" : "border-transparent text-ash hover:text-bone"}`}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={cur === id ? "#d7a84a" : "currentColor"} strokeWidth="1.800" aria-hidden="true"><path d={d} /></svg>{label}</a></li>)}</ul>
      </nav>
      <main id="main" tabIndex={-1} className="shell outline-none lg:pl-[208px]"><div key={[a, ...rest].join("/")} className="view mx-auto max-w-6xl px-4 pb-32 pt-4 lg:pb-12">{view}</div></main>
    </>
  );
}
