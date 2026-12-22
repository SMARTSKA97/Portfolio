---
title: CyclingAnalyser
summary: A Streamlit workspace for cyclists who want to compare repeated efforts inside a recorded ride.
highlight: ["Interval analysis", "Select a stretch of a ride on the timeline to isolate an effort.", "Adjust the boundaries, name and notes in the block table before comparing intervals."]
category: Fitness analytics
repo: https://github.com/SMARTSKA97/CyclingAnalyser
order: 8
tags: [Python, Streamlit, pandas, Plotly, Power analysis, Interval detection]
---
## From a CSV to a workout

A ride average can hide the intervals I care about. I import a CSV, check which columns represent time and power, and inspect the ride on a timeline. The column mapping step lets me correct a guess before it affects every calculation downstream.

## Finding the work intervals

Imagine four five-minute efforts separated by easy riding. A moment of coasting inside one effort can make it look like two separate blocks. The detector smooths the power samples, applies a wattage threshold, discards very short efforts and merges gaps within a configurable limit.

## Reviewing the result

I can select a range on the chart or edit the boundaries directly in the block table. A name, type and note give each effort context. Saving the block layout as a template makes it possible to reuse the same workout structure on another ride.

## Comparing effort

The analysis calculates metrics for each selected block, including normalised power and time in zones relative to functional threshold power. I can compare the first effort with the last and inspect the underlying trace when the summaries differ. The choice of threshold and smoothing affects the detected blocks, so the editable boundaries are important.
