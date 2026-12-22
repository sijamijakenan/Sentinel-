# SENTINEL build report

> **Update, December 21, 2026 (version 1.1):** the login, server API and database were removed at the owner's request. All data now stays in the browser on one device. Sections below about sign-in, sync, PostgreSQL and Supabase describe version 1.0 only.

December 21, 2026. Version 1.0.0.

## 1. Production readiness

Ready for private personal use after deployment. The build, 95 unit tests and 71 browser checks pass, on both the embedded database and PostgreSQL 16. Two things have not been tested and should be checked before you rely on them: a physical iPhone, and your own hosted Supabase database.

## 2. Standards comparison

Male applicant. Age brackets are chosen from date of birth and test date.

| Event | Georgia DNR | U.S. Marshals, 30–39 | ATF, 30–39 | FBI, 1 point | FBI, 3 points |
|---|---|---|---|---|---|
| 1.5-mile run | under 16:00 | 12:51 | 12:51 | 12:24 | 11:34 |
| Push-ups, 1 min | – | 27 | 27 | – | – |
| Sit-ups, 1 min | – | 36 | 36 | – | – |
| Push-ups, untimed | – | – | – | 30 | 40 |
| Pull-ups | – | – | – | 2 | 6 |
| 300 m sprint | – | – | – | 52.4 s | 49.4 s |
| POST agility course | under 2:07 | – | – | – | – |
| 25 m clothed swim | complete | – | – | – | – |
| Event order | as listed by DNR: course, run, swim | run, push-ups, sit-ups | sit-ups, push-ups, run | pull-ups, sprint, push-ups, run | same |

The FBI requires at least 1 point in each event and 10 in total, so event minimums alone (4 points) fail.

## 3. Source verification

All pages were opened on December 21, 2026.

| Subject | Source | Status |
|---|---|---|
| DNR fitness, interview, background, drug policy | gadnrle.org/selection-process | Verified |
| DNR education, age, POST exam, vision, hearing | gadnrle.org/qualifications-employment | Verified |
| POST course tasks, 870 ft, 2:06 | gpstc.org physical agility testing schedule | Verified |
| USMS minimums | usmarshals.gov fitness-standards | Verified |
| USMS steps and qualifications | usmarshals.gov hiring process, qualifications | Verified (qualifications from page excerpt) |
| ATF minimums and technique | atf.gov pre-employment-physical-task-test | Verified |
| ATF steps and exam parts | atf.gov becoming-special-agent, preparing-atf-special-agent-exam | Verified (from page excerpts) |
| FBI events and point tables | fbijobs.gov physical-requirements, event-1 to event-4 | Verified |
| FBI steps | fbijobs.gov application-and-evaluation-process | Verified |
| Georgia seasons, limits, licenses | eregulations.com/georgia, which publishes for DNR | Verified for 2026–27 |
| Boating law | gadnrle.org boating pages | Verified |
| Photos | Wikimedia Commons license records | 14 of 14 verified |

**Sources that conflict**

- ATF’s fitness page says there are no additional attempts. Its “Becoming a Special Agent” page says retesting is allowed at any time. The app treats the first attempt as the only one.
- DNR says boater education applies to people born “after” and also “on or after” January 1, 1998. The app uses “on or after.”
- The 2026–27 guide prints red drum at 5 fish, 14–23 inches, and says the Board was considering a change. The app tells you to check the live rule.

**Not verified, and labelled that way in the app**

- POST Entrance Exam sections, passing scores and exemptions.
- Rest intervals for DNR and USMS tests, and whether DNR allows retests.
- FBI Phase I sections. The current page does not list them.
- USMS online assessment sections.
- The expected 2027 Ramadan dates (Feb 8 to Mar 9) are calendar estimates and depend on moon sighting.
- General field knowledge (map reading, wildlife biology, first aid basics) is written for SENTINEL and marked as not from an agency page.

## 4. Content

- 39 lessons across Georgia topics, the POST exam, exam skills, communication, ethics, the oral board and federal hiring facts.
- 248 original questions in 30 categories and 7 formats. 144 are Georgia-specific.
- 24 interview questions with guidance.
- Lessons are concise field summaries. They support the official guides and do not replace them.

## 5. Test results

| Suite | Result |
|---|---|
| Unit tests | 95 of 95 |
| Browser suite, embedded database | 71 of 71 |
| Browser suite, PostgreSQL 16 | 71 of 71 |
| Dependency audit (`npm audit`) | 0 known vulnerabilities |

Covered: every route and internal link, sign-in, persistence through a server restart, a second device, pause, resume and rest timers, timer behavior after a simulated sleep, official scoring boundaries, question randomization, timed submission, Eastern time on a Pacific device, daylight saving changes, offline opening and logging, duplicate prevention, encrypted backup and restore, account deletion, and layout at 320, 375, 390, 430, 768, 1024 and 1440 px. An automated WCAG 2.1 A/AA scan found no violations at 390 and 1440 px. Automated scans do not catch everything.

## 6. Security and privacy review

- One owner only, enforced by the database. No registration, no password reset by email.
- Passwords use scrypt with a random salt. Session tokens are random, stored only as hashes, HttpOnly, SameSite=Strict and expire in 30 days.
- Every private endpoint checks the session on the server. Writes also check the request origin.
- Sign-in allows 8 attempts per 15 minutes per address and 40 overall.
- Security headers, noindex and robots.txt are set. No third-party scripts, fonts or images load.
- Your details are in a separate file, never in the repository. A test confirms the app ships with an empty profile.
- Server logs record only error types. Backups can be encrypted on your device with AES-256.
- **Accepted risk:** a readable copy of your data stays on each signed-in device for offline use. Your device passcode protects it. Signing out erases it.
- **Accepted risk:** the content security policy allows inline scripts, which Next.js needs for cached pages.
- **Accepted risk:** someone could deliberately trigger the overall sign-in limit and lock you out for 15 minutes.
- Row-level security is on with no policies, so Supabase’s public API cannot read the tables.

## 7. Operating cost

| Item | Cost |
|---|---|
| Vercel Hobby (personal, non-commercial) | $0 |
| Supabase Free | $0. Limit of 2 active projects. Pauses after 1 week without activity |
| Supabase Pro, only if you want no pausing and daily backups | $25 a month |
| Custom domain | Optional |

## 8. Remaining limitations

- **No reminders while the app is closed.** The app only offers a device notification test. Export deadlines to your calendar instead.
- **iPhone limits.** Safari does not support vibration. Timers use the clock, so the time stays right after the phone sleeps, but the end-of-rest sound will not play while it is locked.
- Offline work syncs when the app is next opened online. iOS cannot sync a closed web app. iOS may also clear storage for a web app that goes unused, so open it online regularly.
- If two devices edit the same item offline, the later edit wins.
- Sign-in needs a connection. Offline use works on a device that is already signed in.
- PDFs are made with the browser’s Print, Save to PDF.
- Interview feedback uses word counts and simple rules. It does not analyze your voice.
- The bank has 248 of the 1,000 questions planned for later phases. Rainbow trout, mallard and several other species still need photos.
- The training engine follows general principles and is not medical advice.
