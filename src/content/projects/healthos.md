---
title: HealthOS
summary: Compare training load and time spent in each training zone.
category: Fitness analytics
role: Fitness analytics developer
site: https://healthos.ska97homelab.uk
status: Implemented workflows · Release unconfirmed
featured: true
order: 2
tags: [Training load, Zone analysis]
---
## Reading my training history

I built HealthOS to understand my own training and recovery. The goal screen requests 90 days of zone data so I can compare how much of my training falls into each intensity range.

## Missing data needs its own state

A chart filled with sample percentages can look like a record of workouts I actually did. An empty response also doesn’t tell me I spent zero minutes in every zone.

When the service returns no history, the chart shows that the data is missing. The written assessment reflects the same gap, so it doesn’t draw conclusions from a sample distribution.
