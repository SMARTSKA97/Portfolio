---
title: HealthOS
summary: An endurance training dashboard for reviewing individual workouts, time in zones and progress towards a goal.
flow: ["Ingest workout", "Modular .NET API", "Analyse zones & load", "Adaptive coaching view"]
highlight: ["Training zones", "Review how much of a workout fell into each intensity zone.", "The activity service requests a zone breakdown for the selected workout. The goal view also handles gaps in training history."]
category: Fitness analytics
role: Fitness analytics developer
site: https://healthos.ska97homelab.uk
status: Private deployment
privateSite: true
featured: true
order: 2
tags: [Angular, .NET Core, Training load, Zone analysis, Recovery, Workout planning]
---
## What did the training week contain?

Distance alone makes two very different weeks look alike. A short session of hard intervals and an easy ride contribute different kinds of effort. I built HealthOS to follow that difference from a goal overview down to a single activity.

## Modular monolith architecture

The backend is organised as a .NET modular monolith (`src/HealthOS.slnx`) with a shared domain building block (`HealthOS.BuildingBlocks.Domain`), an API host (`HealthOS.Api`) and dedicated domain modules under `src/Modules/`:

- **Ingestion** — imports workout data (including `.zwo` workouts and external integrations such as Strava).
- **Workouts** — activity details, recorded streams, power curves and workout library/builder.
- **Analytics** — time-in-zones breakdowns, training load and trend aggregations.
- **Goals** — target tracking and 90-day zone distribution evaluations.
- **Recovery** — recovery readings and readiness evaluations.
- **Routes** and **Nutrition** — supporting modules for endurance planning.

The **Angular** frontend (`frontend/src/app/`) splits cleanly into `core` services and `features` views, packaged with Docker Compose and automated tests.

## Inspecting a session and 90-day history

I can start with activities in a date range and open a workout to inspect its metrics. The activity service separates basic details, recorded streams, the power curve and time in zones. The curve helps compare sustained efforts over different durations, while the zone breakdown shows where session time went.

The goal detail view requests a 90-day zone distribution. If the service returns no history, both the chart and the written assessment explicitly indicate the gap—zero minutes in a zone is a valid measurement, whereas empty history gives no basis for that conclusion.

## Planning the next session

The training calendar, workout library and builder sit alongside the adaptive service, which exposes recovery evaluations, progression levels, event readiness and a log of coaching decisions so I can inspect the context behind every recommendation next to recorded workouts.
