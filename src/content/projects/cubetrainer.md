---
title: CubeTrainer
screenshot: /projects/cubetrainer.webp
screenshotAlt: CubeTrainer algorithm library with case diagrams and training controls.
summary: A speedcubing timer and case trainer for practising algorithms, measuring solves and finding weak spots.
highlight: ["Practice progress", "Each solver can mark a case as unlearned, learning or finished.", "The API checks the case identifier and status before saving progress for that user."]
category: Learning
repo: https://github.com/SMARTSKA97/CubeTrainer
site: https://cubetrainer.ska97homelab.uk
order: 9
tags: [Angular, ASP.NET Core, PostgreSQL, Move playback, Recall practice]
---
## Two kinds of practice

When I recognise a cube case but hesitate on the moves, I want to repeat that exact case. When I want to measure progress, I need random scrambles. CubeTrainer brings both routines into one application. I can inspect the orientation, replay the moves and mark a case for another practice session.

## Timing a solve

The timer shows a preview of the scramble. I hold the space bar or touch the timer until it turns green, release to start, then tap to stop. Optional competition-style inspection adds two seconds after 15 seconds and marks the attempt as a DNF after 17 seconds.

## Why one failed solve matters

For an average of five solves, the calculator drops the best and worst results. A single DNF occupies the worst slot. Two failed attempts make the average itself a DNF. Tests cover these cases, time penalties and finding the best average across overlapping sets of five.

## Tracking progress

The Angular interface handles practice and timing. The ASP.NET Core API validates case updates and records progress by user in PostgreSQL. I can revisit cases marked as learning while keeping my solve history separate from lesson completion.
