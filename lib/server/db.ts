import "server-only";
import { SCHEMA } from "./schema";

export type Row = Record<string, unknown>;
export type Query = <T = Row>(sql: string, params?: unknown[]) => Promise<T[]>;
export interface Db { q: Query; tx<T>(fn: (q: Query) => Promise<T>): Promise<T> }

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { Pool } = await import("pg");
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
    const ca = process.env.DATABASE_CA_CERT;
    const pool = new Pool({ connectionString: url, max: 3, ssl: local ? undefined : ca ? { ca } : { rejectUnauthorized: process.env.DATABASE_SSL_NO_VERIFY !== "1" } });
    await pool.query("SELECT pg_advisory_xact_lock(711);\n" + SCHEMA); // one implicit transaction, so parallel cold starts cannot collide
    return {
      q: async (s, p) => (await pool.query(s, p as unknown[])).rows,
      async tx(fn) {
        const c = await pool.connect();
        try {
          await c.query("BEGIN");
          const out = await fn(async (s, p) => (await c.query(s, p as unknown[])).rows);
          await c.query("COMMIT");
          return out;
        } catch (e) { await c.query("ROLLBACK"); throw e; } finally { c.release(); }
      },
    };
  }
  if (process.env.VERCEL) throw new Error("DATABASE_URL is required on Vercel");
  const { PGlite } = await import("@electric-sql/pglite");
  const dir = process.env.PGLITE_DIR || "./.data/pg";
  const { mkdirSync } = await import("node:fs");
  mkdirSync(/* turbopackIgnore: true */ dir, { recursive: true });
  const pg = new PGlite(dir);
  await pg.exec(SCHEMA);
  return {
    q: async <T,>(s: string, p?: unknown[]) => (await pg.query<T>(s, p as unknown[])).rows,
    tx: (fn) => pg.transaction((t) => fn(async <T,>(s: string, p?: unknown[]) => (await t.query<T>(s, p as unknown[])).rows)),
  };
}

const g = globalThis as unknown as { __sentinelDb?: Promise<Db> };
export function db(): Promise<Db> {
  g.__sentinelDb ??= connect().catch((e) => { g.__sentinelDb = undefined; throw e; });
  return g.__sentinelDb;
}
