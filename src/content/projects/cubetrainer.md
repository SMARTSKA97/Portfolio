---
title: CubeTrainer
role: Full-stack developer
status: Public deployment
screenshot: /projects/cubetrainer.webp
screenshotAlt: CubeTrainer algorithm library with case diagrams and training controls.
summary: A speedcubing timer and case trainer for practising algorithms, measuring solves and finding weak spots.
flow: ["Angular PWA / Android", "ASP.NET Core 10 API", "Flyway-migrated PostgreSQL", "Offline outbox sync"]
highlight: ["Practice progress", "Each solver can mark a case as unlearned, learning or finished.", "The API checks the case identifier and status before saving progress for that user."]
roadmap:
  - Legal review of age-13 policy against India's DPDP Act parental-consent rules before wider public launch.
  - Connect additional OAuth providers directly inside Settings on the Android app.
category: Learning
repo: https://github.com/SMARTSKA97/CubeTrainer
site: https://cubetrainer.ska97homelab.uk
order: 9
tags: [Angular, ASP.NET Core, PostgreSQL, Flyway, Capacitor, Move playback, Recall practice]
---
## Two kinds of practice

When I recognise a cube case but hesitate on the moves, I want to repeat that exact case. When I want to measure progress, I need random scrambles. CubeTrainer brings both routines into one offline-first application with 8 J-Perm algorithm sets (2-Look OLL/PLL, Full OLL 57, Full PLL 21, COLL 28, Winter Variation 27, OH OLL/PLL) plus F2L Basic/Advanced/Expert (138 cases), multi-pair F2L, Beginner method and last-layer combos.

## Timing a solve and auto-learning

The timer shows a 15/20/25-move scramble and orientation net (*"Top white · Front green · right red"*). Holding Space or touch until green starts the solve on release, with optional WCA 15 s inspection (+2 after 15 s, DNF after 17 s, beeps at 8 s and 12 s). Every solve saves its exact scramble for later retries and comparison.

- **Average calculation**: Ao5/Ao12/Ao100 drop the best and worst results; one DNF takes the worst slot, and two DNFs invalidate the average.
- **Auto-learning**: a case graduates to *finished* when the last 5 solves average at or under the set target with no DNF, slowest under 1.6x target, across at least 2 days; slow streaks or recent DNFs move it back to *learning*.
- **Spaced repetition (`Today`)**: boxes 0–5 schedule rest intervals of 0/1/3/7/14/30 days.
- **Optimal cross solver**: BFS over the 4 cross edges comparing all six colours.

## System architecture

Dependencies point strictly inwards across the ASP.NET Core 10 (.NET 10 LTS) API (`Domain`, `Application`, `Infrastructure`, `Api`), paired with an Angular 22 web/PWA frontend and Capacitor Android wrapper:

- **Request pipeline**: `/api/v1/...` → RFC 9457 `ProblemDetails` exception handler → security headers → CORS → per-IP fixed-window rate limiter → endpoint → use-case service returning `Result<T>` → repository → PostgreSQL.
- **Database governance**: Flyway migrations in `db/migrations` are the sole owner of the schema. `/health/ready` checks both DB connectivity and Flyway history; the runtime DB role holds DML rights only.
- **Auth & security**: JWT + rotating refresh cookie, optional TOTP (RFC 6238) 2FA with 10 recovery codes, OAuth (Google, Microsoft, GitHub, Facebook) with deep-link handoff (`cubetrainer://auth/...`) for Android, breached-password checks and opt-in leaderboards (single/Ao5/Ao12).
- **Offline-first sync**: guests stay completely local; signed-in users write to an on-device store and sync via a push-then-pull cursor outbox with 90-day delete tombstones.

## Deployment and verification

Production splits concerns across GitHub Actions (build, test, Flyway migration, Render deploy hook), Cloudflare Workers static assets for the Angular PWA, Render (Docker) for the API, Neon Postgres and Brevo for transactional email. Android releases ship as signed APKs via GitHub Releases with an in-app updater. Unit and integration tests cover the cube engine, stats, sync logic and real PostgreSQL via `WebApplicationFactory`.
