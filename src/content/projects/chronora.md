---
title: Chronora
role: Solo developer
status: Open source
summary: Turn a personal photo collection into a Windows wallpaper with a live clock, a countdown and colours that adapt to each image.
flow: ["Drop photos in photos/", "Configure in index.html", "Persist to IndexedDB & config", "Load wallpaper.html in Lively"]
highlight: ["Local photo storage", "Personal photos stay available when the wallpaper restarts.", "An IndexedDB store keeps the images themselves, so the wallpaper can load them even if the original folder moves."]
category: Desktop
repo: https://github.com/SMARTSKA97/Chronora
order: 10
tags: [JavaScript, IndexedDB, Canvas, Lively Wallpaper, Countdowns]
---
## A countdown that stays in sight

I wanted an upcoming ride or personal milestone to be visible whenever I returned to my desktop. Chronora runs as a live wallpaper or Windows screensaver through Lively Wallpaper. The setup wizard (`index.html`) lets me pick a folder of photos without renaming files, choose a target date and time or preset, and save the configuration for the presentation view (`wallpaper.html`).

## Architecture and modules

Chronora is structured as zero-CORS static HTML, CSS and vanilla JavaScript so it works natively via `file:///` or inside Lively's embedded web engine with no backend or local server:

- `js/setup.js` — setup wizard controller, folder picker and configuration manager.
- `js/photostore.js` — persistent photo storage engine backed by IndexedDB.
- `js/wallpaper.js` — slideshow engine, dual-layer 1.8 s crossfade, subtle Ken Burns drift and keyboard controls (`Space`/`→`, `P`/`←`, `F`, `S`).
- `js/countdown.js` — millisecond-accurate countdown math and formatters with a celebratory state at zero.
- `js/theme.js` — canvas image analyser for luminance and dominant hues.
- `config/config.json` & `config/config.js` — dual configuration output for standard JSON and zero-CORS script loading.
- `LivelyInfo.json` & `LivelyProperties.json` — package metadata and in-app customization hooks for Lively.

## Resuming after sleep

A slideshow driven by a naive interval timer falls out of step when a laptop sleeps. Chronora uses wall-clock slots to decide which photo belongs on screen. With a 30-minute rotation, a machine that wakes at 10:42 picks up the 10:30 slot and still switches cleanly at 11:00.

## Keeping the clock readable

A white clock looks fine against a forest and disappears against a bright sky. The adaptive colour engine samples each rotating photo on a canvas, estimates luminance and dominant hues, and updates text colour, ambient glow and contrast scrims in real time. Two image layers crossfade between photos while the countdown stays locked in place.

## Running offline and Lively integration

Six sample wallpapers ship in `photos/` so the project runs immediately after cloning. Because Windows sandboxes Lively from reading arbitrary directories outside the wallpaper folder, keeping photos inside `photos/` and persisting them in IndexedDB keeps everything working offline. Clicking the clock toggles 12h/24h format, and Lively's **Customize** panel exposes event title, rotation interval (30 s to 2 h), adaptive colour and ambient drift toggles.
