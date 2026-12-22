// Bundles db/schema.sql into a TS module so serverless deployments need no file reads.
import { readFileSync, writeFileSync } from "node:fs";
const sql = readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8");
writeFileSync(new URL("../lib/server/schema.ts", import.meta.url),
  `// Generated from db/schema.sql by scripts/embed-schema.mjs. Do not edit.\nexport const SCHEMA = ${JSON.stringify(sql)};\n`);
