---
title: CyclingAnalyser
role: Solo developer
status: Open source
summary: A Streamlit workspace for cyclists who want to compare repeated efforts inside a recorded ride.
flow: ["Upload ride CSV", "Confirm column map", "Detect / edit blocks", "Compare & export"]
highlight: ["Interval analysis", "Select a stretch of a ride on the timeline to isolate an effort.", "Adjust the boundaries, name and notes in the block table before comparing intervals."]
roadmap:
  - Add interval quality checks for gaps, duplicate timestamps, sensor dropouts and noisy elevation.
  - Compare rides with deeper cohort and training summaries.
category: Fitness analytics
repo: https://github.com/SMARTSKA97/CyclingAnalyser
order: 8
tags: [Python, Streamlit, pandas, Plotly, Power analysis, Interval detection]
---
## From a CSV to a workout

A ride average hides the intervals that matter. CyclingAnalyser (`cycling_workout_analyzer.py`) lets me upload a ride CSV, confirm the suggested column mappings for time, power and related streams before any math runs, and inspect the full ride on an interactive Plotly timeline.

## Detecting and editing blocks

Imagine four five-minute efforts separated by easy riding. A brief coast inside one effort can split it into two blocks. The **Detect intervals from power** step smooths the power stream, applies a wattage threshold, enforces a minimum duration and merges short gaps within a configurable limit. Candidates can replace or append to existing blocks.

Once detected, I can select a region on the timeline, drag time-range handles to adjust a block visually, or edit names, boundaries, types and notes directly in the block table before saving edits.

## Comparing efforts and zone distributions

- **Flexible metric charts**: inspect block metrics as Bar, Line, Area or Points charts.
- **Time-series overlays**: overlay a single stream across selected blocks, aligned either to ride time or to each block's start.
- **Zone scope**: switch to **All blocks** for a stacked block-by-zone distribution relative to FTP.
- **Exports**: download ride and block analyses as CSV or Excel (`openpyxl`).

## Local persistence and portability

Named analysis setups (column mappings, FTP, metrics and block templates) persist in `.cycling_analysis_setups.json`, and reusable block templates live in `.cycling_block_templates.json`. Both can be exported and imported as JSON without bundling raw ride files. Each analysed ride also updates local ride history so calendar progression can be viewed per ride, weekly average or monthly average.
