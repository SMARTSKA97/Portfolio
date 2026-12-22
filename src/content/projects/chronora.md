---
title: Chronora
summary: Turn a personal photo collection into a Windows wallpaper with a live clock, a countdown and colours that adapt to each image.
highlight: ["Local photo storage", "Personal photos stay available when the wallpaper restarts.", "An IndexedDB store keeps the images themselves, so the wallpaper can load them even if the original folder moves."]
category: Desktop
repo: https://github.com/SMARTSKA97/Chronora
order: 10
tags: [JavaScript, IndexedDB, Canvas, Lively Wallpaper, Countdowns]
---
## A countdown that stays in sight

I wanted an upcoming ride or personal milestone to be visible whenever I returned to my desktop. Chronora runs as a wallpaper or screensaver through Lively on Windows. The setup page lets me choose a folder of photos, set a target date and time, and save the configuration for the wallpaper.

## Resuming after sleep

A slideshow driven by a timer can fall out of step when a laptop sleeps. I use wall-clock slots to decide which photo belongs on screen. With a half-hour rotation, a machine that wakes at 10:42 picks up the 10:30 slot. The next change still happens at 11:00.

## Keeping the clock readable

A white clock looks fine against a forest and disappears against a bright sky. The colour engine samples the photo on a canvas, estimates brightness and dominant hues, and adjusts the text, glow and shading. Two image layers let one photograph fade into the next while the countdown stays in place.

## Running offline

The setup and wallpaper pages run locally. IndexedDB stores selected photos in the browser environment. That keeps the wallpaper independent of an image server and makes the local browser profile part of the setup to preserve.
