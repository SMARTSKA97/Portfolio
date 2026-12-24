---
flow: ["Submit guess", "Validate word", "Score letters", "Update round"]
title: Zenigma
screenshot: /projects/zenigma.webp
screenshotAlt: Zenigma guest dashboard with daily challenges and quests.
summary: A collection of daily logic and word puzzles with offline practice, streaks and leaderboards.
highlight: ["Fair guesses", "An invalid word leaves the player’s remaining guesses untouched.", "API tests check that hard mode is enforced on the server and the answer stays hidden until the game ends."]
category: Games
repo: https://github.com/SMARTSKA97/Zenigma
site: https://zenigma.ska97homelab.uk
order: 5
tags: [Angular, .NET Core, PostgreSQL, Daily puzzles, Offline play]
---
## A short daily challenge

Zenigma is for people who enjoy a few minutes of problem solving each day. A player can choose a spatial puzzle like Crowns, work through Sudoku or try Word Guess. Daily play gives people a shared challenge. Practice gives them room to learn a game at their own pace.

## A fair round of Word Guess

The server checks each submitted word. A word outside the accepted list leaves the attempt count unchanged. A valid but incorrect guess consumes one of six chances. The answer stays hidden until the round ends, and hard mode checks are applied by the API.

## When a streak is still alive

If someone played yesterday and opens the game this morning, the day is still available to them. The streak calculation keeps that run active. A fully missed day breaks the current run while preserving the player’s best result. Tests cover both boundaries and the case where an earlier streak was longer.

## Web and mobile

The Angular client supports play on the web and offline practice. The .NET API and PostgreSQL support account features and shared results. I treat a personal practice attempt and a result shown on a leaderboard as different contexts when explaining scores.
