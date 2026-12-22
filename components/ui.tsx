"use client";
import { useId, useMemo, useState, type ReactNode, type InputHTMLAttributes, type TextareaHTMLAttributes, type SelectHTMLAttributes } from "react";
import { pretty } from "@/lib/dates";

/** Original insignia: a sentry chevron inside a compass-notched hexagon. */
export function Insignia({ size = 40, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <path d="M32 3 57 17.5v29L32 61 7 46.5v-29Z" stroke="#718160" strokeWidth="2.5" />
      <path d="M32 3v8M32 53v8M7 32h7M50 32h7" stroke="#d7a84a" strokeWidth="2.5" />
      <path d="M18 40 32 24l14 16" stroke="#e8eae5" strokeWidth="5" strokeLinejoin="miter" />
      <path d="M23 47.5 32 37.500l9 10" stroke="#d7a84a" strokeWidth="4" />
      <path d="M32 14.500 35 20l-3 2.500L29 20Z" fill="#d7a84a" />
    </svg>
  );
}
/** Contour lines come from a real height field, traced once. */
export function Backdrop() {
  const d = useMemo(() => {
    const W = 48, H = 60, f = (x: number, y: number) => Math.sin(x * 0.21 + 1.3) * Math.cos(y * 0.17) + 0.7 * Math.sin((x + y) * 0.13 + 2) + 0.45 * Math.cos(x * 0.33 - y * 0.29);
    let out = "";
    for (let l = -1.6; l < 1.8; l += 0.2) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const a = f(x, y) - l, b = f(x + 1, y) - l, c = f(x + 1, y + 1) - l, e = f(x, y + 1) - l, p: number[][] = [];
      if (a * b < 0) p.push([x + a / (a - b), y]); if (b * c < 0) p.push([x + 1, y + b / (b - c)]); if (e * c < 0) p.push([x + e / (e - c), y + 1]); if (a * e < 0) p.push([x, y + a / (a - e)]);
      for (let i = 0; i + 1 < p.length; i += 2) out += `M${(p[i][0] * 10).toFixed(0)} ${(p[i][1] * 10).toFixed(0)}L${(p[i + 1][0] * 10).toFixed(0)} ${(p[i + 1][1] * 10).toFixed(0)}`;
    }
    return out;
  }, []);
  return (
    <div className="bg-ops" aria-hidden="true">
      <svg preserveAspectRatio="xMidYMid slice" viewBox="0 0 480 600">
        <defs><pattern id="gr" width="60" height="60" patternUnits="userSpaceOnUse"><path d="M60 0H0V60" fill="none" stroke="#e8eae5" strokeOpacity=".022" strokeWidth=".6" /><path d="M-3 0h6M0-3v6" stroke="#718160" strokeOpacity=".22" strokeWidth=".6" /></pattern></defs>
        <path d={d} fill="none" stroke="#718160" strokeOpacity=".12" strokeWidth=".7" /><rect width="480" height="600" fill="url(#gr)" />
      </svg>
    </div>
  );
}
export const Panel = ({ n, title, right, children, className = "", id }: { n?: string; title?: string; right?: ReactNode; children?: ReactNode; className?: string; id?: string }) => (
  <section className={"panel " + className} id={id}>
    {title && <div className="mb-3 flex items-start justify-between gap-3"><h2 className="text-[21px]">{n && <span className="num mr-2 text-[14px] font-medium text-ranger">{n}</span>}{title}</h2>{right}</div>}
    {children}
  </section>
);
export function PageHead({ n, title, sub, back }: { n?: string; title: string; sub?: string; back?: string }) {
  return (
    <div className="mb-4 mt-1">
      {back && <a href={"#/" + back} className="noprint -ml-1 mb-1 inline-flex min-h-11 items-center gap-2 px-1 text-[14px] text-ash hover:text-amber"><span aria-hidden="true">←</span> Back</a>}
      <h1 className="text-[34px] sm:text-[42px]">{n && <span className="num mr-3 align-middle text-[16px] font-medium text-ranger">{n}</span>}{title}</h1>
      {sub && <p className="mt-1.5 max-w-2xl text-ash">{sub}</p>}
    </div>
  );
}
export function Ring({ value, size = 76, label, sub }: { value: number | null; size?: number; label?: string; sub?: string }) {
  const r = 32, c = 2 * Math.PI * r;
  return (
    <div className="flex items-center gap-3">
      <svg width={size} height={size} viewBox="0 0 76 76" role="img" aria-label={`${label ?? "Score"}: ${value === null ? "no data" : value + " percent"}`} className="flex-none">
        {Array.from({ length: 24 }, (_, i) => <path key={i} d="M38 1.500v3" stroke="#3b453f" strokeWidth="1" transform={`rotate(${i * 15} 38 38)`} />)}
        <circle cx="38" cy="38" r={r} fill="none" stroke="#2b332e" strokeWidth="5" />
        {value !== null && value > 0 && <circle cx="38" cy="38" r={r} fill="none" stroke={value >= 100 ? "#9db188" : "#d7a84a"} strokeWidth="5" strokeDasharray={`${(c * Math.min(100, value)) / 100} ${c}`} transform="rotate(-90 38 38)" />}
        <text x="38" y="43.500" textAnchor="middle" fill="#e8eae5" fontSize={value === null ? 18 : 17} fontFamily="var(--font-num)" fontWeight="600">{value === null ? "–" : value}</text>
      </svg>
      {(label || sub) && <div className="min-w-0"><div className="font-medium">{label}</div><div className="small muted">{sub}</div></div>}
    </div>
  );
}
export const Bar = ({ value, max = 100, label }: { value: number; max?: number; label: string }) => (
  <div role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={max} className="h-[7px] w-full bg-line"><div className="h-full bg-amber" style={{ width: `${Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100))}%` }} /></div>
);
export const Stat = ({ label, value, unit, note }: { label: string; value: ReactNode; unit?: string; note?: ReactNode }) => (
  <div className="min-w-0"><div className="small muted">{label}</div><div className="num text-[25px] font-semibold leading-tight">{value}{unit && <span className="ml-1 text-[14px] font-normal text-ash">{unit}</span>}</div>{note && <div className="small muted">{note}</div>}</div>
);
export function Field({ label, hint, ...p }: { label: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return <div><label className="lab" htmlFor={id}>{label}</label><input id={id} className="field" autoComplete="off" {...p} />{hint && <div className="small muted mt-1">{hint}</div>}</div>;
}
export function Area({ label, ...p }: { label: string } & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return <div><label className="lab" htmlFor={id}>{label}</label><textarea id={id} className="field" {...p} /></div>;
}
export function Pick({ label, options, ...p }: { label: string; options: [string, string][] } & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return <div><label className="lab" htmlFor={id}>{label}</label><select id={id} className="field" {...p}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></div>;
}
/** Text input that commits on blur, so typing never fights the sync layer. */
export function Commit({ label, value, onSave, area, type = "text", placeholder, hint }: { label: string; value: string | number | undefined; onSave: (v: string) => void; area?: boolean; type?: string; placeholder?: string; hint?: string }) {
  const [v, setV] = useState<string | null>(null);
  const shown = v ?? String(value ?? "");
  const p = { value: shown, placeholder, onChange: (e: { target: { value: string } }) => setV(e.target.value), onBlur: () => { if (v !== null && v !== String(value ?? "")) onSave(v); setV(null); } };
  return area ? <Area label={label} {...p} /> : <Field label={label} type={type} hint={hint} inputMode={type === "number" ? "decimal" : undefined} step="any" {...p} />;
}
export function Check({ on, onChange, label, detail, right }: { on: boolean; onChange: (v: boolean) => void; label: ReactNode; detail?: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex items-start border-t border-line first:border-t-0">
      <button type="button" role="checkbox" aria-checked={on} onClick={() => onChange(!on)} className="row !border-0 !items-start">
        <span className="box" aria-hidden="true">{on && <svg width="16" height="16" viewBox="0 0 16 16"><path d="m2.500 8.500 3.500 3.500 7.500-8" fill="none" stroke="currentColor" strokeWidth="2.500" /></svg>}</span>
        <span className="min-w-0 pt-0.5"><span className={on ? "text-ash" : "ttl"}>{label}</span>{detail && <span className="small muted block">{detail}</span>}</span>
      </button>{right}
    </div>
  );
}
export function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return <div role="group" aria-label={label} className="flex flex-wrap gap-2">{options.map(([v, t]) => <button key={v} type="button" aria-pressed={v === value} className={"btn sm " + (v === value ? "on" : "")} onClick={() => onChange(v)}>{t}</button>)}</div>;
}
export const Scale = ({ label, value, onChange, lo, hi }: { label: string; value?: number; onChange: (n: number) => void; lo: string; hi: string }) => (
  <div><div className="mb-1.5 flex justify-between gap-3 text-[13px] text-ash"><span>{label}</span><span>{lo} to {hi}</span></div><div role="group" aria-label={label} className="grid grid-cols-5 gap-1.5">{[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} aria-pressed={value === n} className={"btn sm num !px-0 " + (value === n ? "on" : "")} onClick={() => onChange(n)}>{n}</button>)}</div></div>
);
export const Empty = ({ children, go, label }: { children: ReactNode; go?: string; label?: string }) => <div className="py-2"><p className="muted">{children}</p>{go && <a className="btn sm mt-3" href={"#/" + go}>{label}</a>}</div>;
export const Src = ({ url, children }: { url?: string; children: ReactNode }) => (url ? <a className="src" href={url} target="_blank" rel="noreferrer noopener">{children}</a> : <span>{children}</span>);
export function Details({ title, children, open }: { title: ReactNode; children: ReactNode; open?: boolean }) {
  return <details open={open} className="group border-t border-line first:border-t-0"><summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-2 font-medium [&::-webkit-details-marker]:hidden"><span>{title}</span><span aria-hidden="true" className="text-steel transition-transform group-open:rotate-45">+</span></summary><div className="pb-4">{children}</div></details>;
}
export interface Pt { d: string; v: number }
/** Single-series trend: 2px line, direct end label, hover or tap readout, and a table view. */
export function Trend({ points, fmt = String, goal, goalLabel, label, invert }: { points: Pt[]; fmt?: (n: number) => string; goal?: number; goalLabel?: string; label: string; invert?: boolean }) {
  const [hi, setHi] = useState<number | null>(null);
  if (points.length < 2) return <p className="muted small py-3">{points.length ? `One entry so far: ${fmt(points[0].v)}. Two make a trend.` : "No entries yet."}</p>;
  const W = 560, H = 190, L = 52, R = 14, T = 16, B = 26;
  const xs = points.map((p) => Date.parse(p.d)), vs = points.map((p) => p.v).concat(goal ?? []);
  let lo = Math.min(...vs), top = Math.max(...vs); const pad = (top - lo || Math.abs(top) || 1) * 0.15; lo = Math.max(0, lo - pad); top += pad;
  const X = (t: number) => L + ((t - xs[0]) / (xs[xs.length - 1] - xs[0] || 1)) * (W - L - R), Y = (v: number) => { const k = (v - lo) / (top - lo); return T + (invert ? k : 1 - k) * (H - T - B); };
  const i = hi ?? points.length - 1, cur = points[i];
  const move = (e: React.PointerEvent<SVGSVGElement>) => { const b = e.currentTarget.getBoundingClientRect(), x = ((e.clientX - b.left) / b.width) * W; let k = 0; xs.forEach((t, j) => { if (Math.abs(X(t) - x) < Math.abs(X(xs[k]) - x)) k = j; }); setHi(k); };
  return (
    <figure>
      <figcaption className="flex items-baseline justify-between gap-3"><span className="small muted">{label}{invert ? " (up is faster)" : ""}</span><span className="num text-[15px]"><b>{fmt(cur.v)}</b> <span className="text-ash">{pretty(cur.d, { month: "short", day: "numeric" })}</span></span></figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-1 w-full touch-pan-y" role="img" aria-label={`${label}. From ${fmt(points[0].v)} to ${fmt(points[points.length - 1].v)}.`} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setHi(null)}>
        {[0, 0.5, 1].map((k) => { const v = lo + (top - lo) * k; return <g key={k}><path d={`M${L} ${Y(v)}H${W - R}`} stroke="#2b332e" /><text x={L - 7} y={Y(v) + 4} textAnchor="end" fontSize="11.500" fill="#a9b2ab" fontFamily="var(--font-num)">{fmt(Math.round(v * 10) / 10)}</text></g>; })}
        {goal !== undefined && <g><path d={`M${L} ${Y(goal)}H${W - R}`} stroke="#9db188" strokeDasharray="5 4" /><text x={W - R} y={Y(goal) - 5} textAnchor="end" fontSize="11.500" fill="#a9b2ab">{goalLabel}</text></g>}
        <path d={points.map((p, j) => `${j ? "L" : "M"}${X(xs[j]).toFixed(1)} ${Y(p.v).toFixed(1)}`).join("")} fill="none" stroke="#d7a84a" strokeWidth="2" strokeLinejoin="round" />
        {hi !== null && <path d={`M${X(xs[i])} ${T}V${H - B}`} stroke="#89938c" strokeWidth="1" />}
        <circle cx={X(xs[i])} cy={Y(cur.v)} r="5" fill="#d7a84a" stroke="#121614" strokeWidth="2" />
        <text x={L} y={H - 7} fontSize="11.500" fill="#a9b2ab">{pretty(points[0].d, { month: "short", day: "numeric" })}</text><text x={W - R} y={H - 7} textAnchor="end" fontSize="11.500" fill="#a9b2ab">{pretty(points[points.length - 1].d, { month: "short", day: "numeric" })}</text>
      </svg>
      <details className="small muted"><summary className="inline-flex min-h-11 cursor-pointer items-center">View as table</summary><table className="t"><tbody>{[...points].reverse().map((p, j) => <tr key={j}><td>{pretty(p.d)}</td><td className="num">{fmt(p.v)}</td></tr>)}</tbody></table></details>
    </figure>
  );
}
export function Bars({ data, label, fmt = String }: { data: { k: string; v: number }[]; label: string; fmt?: (n: number) => string }) {
  const max = Math.max(...data.map((d) => d.v), 1e-9);
  return (
    <figure><figcaption className="small muted mb-2">{label}</figcaption>
      <ul className="flex h-[130px] items-end gap-[3px]">{data.map((d, i) => <li key={i} className="group relative flex h-full flex-1 flex-col justify-end" title={`${d.k}: ${fmt(d.v)}`}><span className="num mb-1 text-center text-[11px] text-ash">{d.v ? fmt(d.v) : ""}</span><span className="block rounded-t-[4px] bg-ranger group-hover:bg-amber" style={{ height: `${(d.v / max) * 78}%`, minHeight: d.v ? 3 : 0 }} /><span className="mt-1 truncate border-t border-edge pt-1 text-center text-[11px] text-ash">{d.k}</span></li>)}</ul>
    </figure>
  );
}
