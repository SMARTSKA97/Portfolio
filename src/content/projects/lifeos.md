---
flow: ["Sign in", "Choose application", "Route request", "Open workspace"]
title: LifeOS
summary: A shared identity and feedback portal for personal applications that keep their own databases and release schedules.
highlight: ["Independent releases", "Finance and health tools can follow different release schedules.", "The design gives each application its own database and connects accounts through single sign-on."]
category: Productivity
repo: https://github.com/SMARTSKA97/LifeOS
order: 7
tags: [Angular, .NET Core, PostgreSQL, Flyway, Single sign-on, Feedback]
---
## One account across separate applications

I want to move between finance, training and other personal tools without managing a separate identity in each one. LifeOS supplies a common sign-in and portal. A shared account gives users a starting point while each application owns its domain records.

## Where a request belongs

A budget adjustment belongs in FinPlanner. A suggestion about how the budget screen works belongs in the shared feedback hub. Keeping those responsibilities distinct lets me change the finance application without having to release the portal at the same time.

## Following an idea through to release

The portal brings together settings, feedback, articles and administration. Administrators can review submissions and publish updates. A timeline gives people a way to follow work beyond the day they submitted an idea.

## How it fits together

The Angular portal talks to a .NET identity and hub API organised into domain, application, infrastructure and presentation layers. The hub has its own PostgreSQL schema and versioned Flyway migrations. Integrations can arrive independently as each connected application adopts the shared account.
