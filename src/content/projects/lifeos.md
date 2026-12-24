---
flow: ["Sign in via LifeOS SSO", "Select pillar app", "Route to independent API", "Share feedback & changelog"]
title: LifeOS
role: Full-stack developer
status: Active development
summary: A shared identity and feedback portal for personal applications that keep their own databases and release schedules.
highlight: ["Independent releases", "Finance and health tools can follow different release schedules.", "The design gives each application its own database and connects accounts through single sign-on."]
category: Productivity
repo: https://github.com/SMARTSKA97/LifeOS
order: 7
tags: [Angular, .NET Core, PostgreSQL, Flyway, Single sign-on, Feedback]
---
## One account across separate applications

LifeOS brings distinct pillars of personal improvement—finance (**FinPlanner**, live), health (**HealthOS**, upcoming), focus and habits—into one calm workspace. Each domain application is **independently deployed** with its own database and release cycle, while LifeOS SSO connects them behind a single account.

## Repository and architecture

- **`api/`** — **.NET 10** Clean Architecture IdP and Hub API (`Domain`, `Application`, `Infrastructure`, `Presentation`, plus unit/integration tests) handling OIDC clients, allowed app config keys, rate limiting, Brevo email and admin bootstrapping.
- **`ui/`** — **Angular 20** (zoneless, standalone, `OnPush`) portal covering authentication, settings vault, shared feedback hub, DB-backed blog and admin console.
- **`db/`** — PostgreSQL bootstrap (`init.sql`) and versioned **Flyway** SQL migrations (`V1`–`V7`).
- **`.github/` & `compose.yaml`** — GitHub Actions CI/CD, Dependabot and local Docker Compose for PostgreSQL, caching and Flyway migrations.

## Where a request belongs

A budget adjustment belongs in FinPlanner. A feature suggestion about how the budget screen works belongs in the shared feedback hub. Keeping domain data separate from identity and feedback lets me ship changes to FinPlanner without redeploying the portal.

## Following an idea to release

An admin account is bootstrapped once via `LifeOS__AdminBootstrapKey` (only active when no admin exists). From `/admin`, I can triage feedback submissions, publish DB-backed blog posts and manage updates so users can follow an idea from submission through release.
