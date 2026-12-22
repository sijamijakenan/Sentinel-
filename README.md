# SENTINEL

Private, single-owner preparation app for four law enforcement tracks. Next.js 16, TypeScript, Tailwind, PostgreSQL. Works offline as an installed web app. No trackers, no AI service, no paid dependency.

Independent personal tool. Not affiliated with any agency.

## Run it on your computer

Needs Node 22.12 or newer.

```sh
npm install
cp .env.example .env.local        # then set SETUP_TOKEN
npm run build
ALLOW_HTTP=1 npm start            # http://localhost:3000
```

With `DATABASE_URL` empty, data goes to an embedded PostgreSQL folder at `.data/pg`. `ALLOW_HTTP=1` is only for local use without HTTPS. Never set it on a real deployment.

On first open: enter the setup token, choose a username and a 12+ character password, and select your private profile file. Setup closes permanently once an owner exists.

## Deploy privately (Vercel and Supabase)

1. Create a **private** Git repository and push this folder. Do not add `*.private.json`; `.gitignore` already blocks it.
2. In Supabase, create a new project. Copy the **transaction pooler** connection string, and the CA certificate from Database settings.
3. In Vercel, import the repository as a new project. Add three environment variables: `SETUP_TOKEN` (run `openssl rand -hex 24`), `DATABASE_URL`, `DATABASE_CA_CERT` (the full PEM text).
4. Deploy. Tables are created on the first request. Open the site right away and finish setup.
5. Delete `SETUP_TOKEN` from Vercel and redeploy.
6. On iPhone, open the site in Safari, tap Share, then Add to Home Screen.

## Everyday maintenance

- Download an encrypted backup monthly: Settings, Backup and restore.
- When DNR publishes the 2027–28 guide, update `lib/content/bank.ga.txt`, `lib/content/lessons.ts`, `lib/content/refs.ts` and `SEASON_END`. The app warns after June 30, 2027.
- Recheck `lib/standards.ts` against each agency page before any test date, then update `VERIFIED`.
- Forgot the password? There is no reset email. Run `DELETE FROM sessions; DELETE FROM owner;` in the database and repeat setup. Records stay.

## Tests

```sh
npm test            # 95 unit tests: scoring boundaries, training engine, dates, question bank
npm run test:e2e    # 71 browser checks (pip install playwright && playwright install chromium)
```

Tests use fictional data from `tests/`. Set `DATABASE_URL` to run the browser suite against real PostgreSQL.

## Layout

| Path | Contents |
|---|---|
| `db/schema.sql` | Database schema |
| `app/api` | Sign-in, sync, backup and account endpoints |
| `lib/standards.ts` | Official standards and FBI point tables |
| `lib/training.ts`, `readiness.ts`, `coach.ts` | Program, readiness and recommendation rules |
| `lib/content` | Lessons, question bank, sources, agency data |
| `components` | Screens |
| `docs/REPORT.md` | Sources, standards, tests, security, cost, limits |
