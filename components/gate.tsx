"use client";
import { useRef, useState } from "react";
import { Field, Insignia } from "./ui";
import { wipe, init } from "@/lib/store";
export function Gate({ mode, done }: { mode: "setup" | "login"; done: () => Promise<void> }) {
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false), [file, setFile] = useState<{ name: string; records: unknown[] } | null>(null), pick = useRef<HTMLInputElement>(null);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget), v = (k: string) => String(f.get(k) ?? "");
    if (mode === "setup" && v("password") !== v("again")) return setErr("The two passwords do not match.");
    setBusy(true); setErr("");
    try {
      const r = await fetch(mode === "setup" ? "/api/setup" : "/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(mode === "setup" ? { token: v("token"), username: v("username"), password: v("password"), records: file?.records } : { username: v("username"), password: v("password") }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) setErr(j.error ?? "The server did not respond. Try again."); else { if (mode === "setup") { await wipe(); await init(); } await done(); }
    } catch { setErr("No connection. Sign-in needs the internet."); }
    setBusy(false);
  }
  async function load(f?: File) {
    if (!f) return;
    try { const j = JSON.parse(await f.text()); if (j.app !== "SENTINEL" || !Array.isArray(j.records)) throw 0; setFile({ name: f.name, records: j.records }); setErr(""); } catch { setErr("That file is not a SENTINEL profile or backup."); }
  }
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-10">
      <div className="mb-8 flex items-center gap-4"><Insignia size={64} /><div><h1 className="text-[40px] tracking-[.12em]">Sentinel</h1><p className="muted">{mode === "setup" ? "One-time owner setup" : "Private access"}</p></div></div>
      <form onSubmit={submit} className="panel space-y-4">
        {mode === "setup" && <Field label="Setup token" name="token" type="password" required hint="The SETUP_TOKEN value from your server settings." />}
        <Field label="Username" name="username" required minLength={3} autoCapitalize="none" autoComplete="username" />
        <Field label="Password" name="password" type="password" required minLength={mode === "setup" ? 12 : 1} autoComplete={mode === "setup" ? "new-password" : "current-password"} hint={mode === "setup" ? "At least 12 characters. There is no reset email, so save it in your password manager." : undefined} />
        {mode === "setup" && <><Field label="Password again" name="again" type="password" required autoComplete="new-password" />
          <div><div className="lab">Private profile file (optional)</div><input ref={pick} type="file" accept=".json,application/json" className="sr-only" aria-label="Private profile file" onChange={(e) => load(e.target.files?.[0])} /><button type="button" className="btn sm w-full" onClick={() => pick.current?.click()}>{file ? file.name : "Choose file"}</button></div></>}
        {err && <p role="alert" className="alertx">{err}</p>}
        <button className="btn go w-full" disabled={busy}>{busy ? "Working" : mode === "setup" ? "Create owner account" : "Sign in"}</button>
      </form>
      <p className="small muted mt-5">Independent personal preparation tool. Not affiliated with or endorsed by any government agency.</p>
    </main>
  );
}
