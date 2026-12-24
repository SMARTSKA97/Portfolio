---
flow: ["Play offline (IndexedDB)", "Shared TS / C# engine", "Sync event log to API", "Update streaks & boards"]
title: Zenigma
role: Full-stack developer
status: Public deployment
screenshot: /projects/zenigma.webp
screenshotAlt: Zenigma guest dashboard with daily challenges and quests.
summary: A collection of daily logic and word puzzles with offline practice, streaks and leaderboards.
highlight: ["Fair guesses", "An invalid word leaves the player’s remaining guesses untouched.", "API tests check that hard mode is enforced on the server and the answer stays hidden until the game ends."]
roadmap:
  - More mind games, blocked cells, iPhone streak reminders and per-game account sync.
  - Android home-screen widget, Word Guess in more languages, level editor and community levels.
  - Google Play release and a native iOS app with a widget.
category: Games
repo: https://github.com/SMARTSKA97/Zenigma
site: https://zenigma.ska97homelab.uk
order: 5
tags: [Angular, .NET Core, PostgreSQL, Flyway, Capacitor, Daily puzzles, Offline play]
---
## A short daily challenge

Zenigma brings daily logic puzzles (**Crowns, Eclipse, Zipline, Patchwork**), **Sudoku** (classic, mini and special rules, Easy to Insane), word games (**Word Guess, Pindown, Chain Link, Word Climb, Wend**) and **25 mind-training games** into one ad-free, offline-first app. Every puzzle ships with the app or is generated on the device, with no tracking or paywalls.

## Architecture: offline-first, one codebase

A single **Angular 22** (zoneless, Signals) codebase powers the web app, installable PWA (including iOS Home Screen instructions) and **Capacitor 8** Android APK:

- **Device-side**: game engines, puzzle generators (`tools/generators`) and an **IndexedDB** event log of results. The app never wakes the backend just by opening.
- **Shared engines**: TypeScript and C# game engines are verified against identical test vectors in `tests/vectors` to prevent rule drift.
- **Backend (`apps/api`)**: **.NET 10 / ASP.NET Core** API handling auth, idempotent event sync, leaderboards, server clock and daily boards.
- **Database (`db/migrations`)**: PostgreSQL managed exclusively via **Flyway** SQL migrations.

## Fair rules and streaks

In Word Guess, the server validates every submitted word. Words outside the dictionary consume zero attempts, valid incorrect guesses consume one of six chances, hard mode is enforced server-side and the answer stays hidden until the round ends. Playing yesterday keeps today's streak alive; missing a full India-time day resets the current streak while preserving the player's best result.

## Verification and releases

CI runs `dotnet test` (including PostgreSQL integration tests via `ZENIGMA_TEST_DB`), `ng test`, puzzle generators, an Android debug build and dependency auditing on every push. Android releases ship via GitHub Releases with per-version release notes and an in-app updater.
