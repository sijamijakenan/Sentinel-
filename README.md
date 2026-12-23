# SENTINEL

Personal preparation app for four law enforcement tracks and an Army special operations track. Next.js 16, TypeScript, Tailwind. No login, no server storage: everything you enter stays in your browser. Works offline as an installed web app. No trackers, no AI service, no paid dependency.

Independent personal tool. Not affiliated with any agency.

## Run it on your computer

Needs Node 22.12 or newer.

```sh
npm install
npm run build
npm start            # http://localhost:3000
```

## Deploy

Import the repository in Vercel. No environment variables or database are needed. On iPhone, open the site in Safari, tap Share, then Add to Home Screen, and load your profile from the new icon.

Never commit a `*.private.json` file. `.gitignore` already blocks it.

## Everyday maintenance

- Download an encrypted backup monthly: Settings, Backup and restore.
- When DNR publishes the 2027–28 guide, update `lib/content/bank.ga.txt`, `lib/content/lessons.ts`, `lib/content/refs.ts` and `SEASON_END`. The app warns after June 30, 2027.
- Recheck `lib/standards.ts` against each agency page before any test date, then update `VERIFIED`.
- Data lives on one device. A backup file is the only way to move or recover it.

## Tests

```sh
npm test            # 95 unit tests: scoring boundaries, training engine, dates, question bank
npm run test:e2e    # browser checks (pip install playwright && playwright install chromium)
```

Tests use fictional data from `tests/`.

## Layout

| Path | Contents |
|---|---|
| `lib/store.ts` | On-device storage and backup |
| `lib/standards.ts` | Official standards and FBI point tables |
| `lib/training.ts`, `readiness.ts`, `coach.ts` | Program, readiness and recommendation rules |
| `lib/content` | Lessons, question bank, sources, agency data |
| `components` | Screens |
| `docs/REPORT.md` | Sources, standards, tests, security, cost, limits |
