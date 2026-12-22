// Turns the pipe-delimited question banks into importable modules, after validating them.
import { readFileSync, writeFileSync } from "node:fs";
const len = { c: 10, t: 7, m: 7, i: 11, p: 11, s: 10, w: 10 };
for (const n of ["ga", "core"]) {
  const u = new URL(`../lib/content/bank.${n}`, import.meta.url).href;
  const t = readFileSync(new URL(u + ".txt"), "utf8");
  t.split("\n").forEach((l, i) => { if (l && l[0] !== "#" && l.split("|").length !== len[l[0]]) throw new Error(`bank.${n}.txt line ${i + 1}: wrong field count`); });
  writeFileSync(new URL(u + ".ts"), `// Generated from bank.${n}.txt. Do not edit.\nexport default ${JSON.stringify(t)};\n`);
}
