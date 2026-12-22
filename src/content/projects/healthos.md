---
title: HealthOS
summary: An endurance training dashboard for reviewing individual workouts, time in zones and progress towards a goal.
highlight: ["Training zones", "Review how much of a workout fell into each intensity zone.", "The activity service requests a zone breakdown for the selected workout. The goal view also handles gaps in training history."]
category: Fitness analytics
role: Fitness analytics developer
site: https://healthos.ska97homelab.uk
status: Implemented workflows · Release unconfirmed
featured: true
order: 2
tags: [Angular, Training load, Zone analysis, Recovery, Workout planning]
---
## What did the training week contain?

Distance alone makes two very different weeks look alike. A short session of hard intervals and an easy ride contribute different kinds of effort. I built HealthOS to follow that difference from a goal overview down to a single activity.

## Inspecting a session

I can start with activities in a date range and open a workout to inspect its metrics. The activity service separates basic details, recorded streams, the power curve and time in zones. The curve helps me compare sustained efforts over different durations. The zone breakdown shows where the session time went.

## Looking back over 90 days

The goal detail view requests a 90-day zone distribution. If the service returns no history, the chart and the written assessment both indicate the gap. Zero minutes in a particular zone is a valid measurement. An empty history gives me no basis for that conclusion.

## Planning the next session

The project also includes a training calendar, workout library and builder. The adaptive service exposes recovery evaluations, progression levels, event readiness and a log of coaching decisions. That history lets me inspect the context behind a recommendation alongside my recorded workouts.
