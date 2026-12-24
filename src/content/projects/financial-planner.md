---
title: FinPlanner
roadmap:
  - Repair statement imports.
  - Account for investment start dates when calculating growth.
  - Add bulk entry and a year-end recap.
screenshot: /projects/financial-planner.webp
screenshotAlt: FinPlanner homepage showing a sample spendable cash calculation.
summary: Track spendable cash, card debt and recurring commitments in one place.
featured: true
order: 1
highlight: ["Month-end payments", "A payment due on 31 January can fall on 28 February and return to 31 March.", "The calculator uses the original start date for every recurrence, so shorter months don’t shift future payments."]
category: Personal finance
status: Public deployment
role: Full-stack developer
tags: [Angular, .NET Core, PostgreSQL, Redis, Brevo, Flyway, xUnit, Cypress]
site: https://finplanner.ska97homelab.uk
repos:
  API: https://github.com/FinPlannerApp/api
  UI: https://github.com/FinPlannerApp/ui
---
## What can I spend today?

The dashboard brings together credit cards, debit cards, EMIs, investments (including EPF passbook breakdowns), insurance, goals, shared expenses, budgets and recurring transactions. I built it to answer a question that a bank balance alone cannot answer: how much cash is actually left after commitments?

## Sign conventions and calendar rules

- **One liability, two signs**: if I have ₹10,000 in cash and owe ₹2,000 on a card, the UI displays −₹2,000 while calculations keep the amount owed positive (`10000 - 2000 = ₹8,000`), avoiding double-negation bugs.
- **Five Mondays in a month**: a weekly expense of ₹500 costs ₹2,000 or ₹2,500 depending on the calendar. The recurring calculator counts matching weekdays between active start and end dates.
- **Month-end anchors**: a payment due on 31 January falls on 28 February and returns to 31 March by referencing the original start date.
- **Held balances**: accounts marked as held for someone else stay visible on their account cards while being excluded from personal totals.

## Settling shared bills

Suppose I pay ₹900 for three people sharing dinner equally. My share is ₹300 and the other two owe me ₹300 each, but the full ₹900 has already left my account. The split calculator updates net balances only when a settlement completes, leaving pending payments out, and simplifies chains of debts to minimise transfers.

## Architecture across two repositories

The **Angular 20** PWA (standalone components, `OnPush`, Signals, PrimeNG, Chart.js, XLSX/CSV import) and **.NET 10 / ASP.NET Core** Clean Architecture API (`Domain`, `Application`, `Infrastructure`, `Presentation`) live in separate repositories.

- **Auth & security**: ASP.NET Core Identity with Argon2id hashing, short-lived JWTs, rotating refresh tokens in PostgreSQL, TOTP 2FA, security passcode prompts and Redis-backed OTP/pending-registration TTL storage.
- **Smart caching**: configurable in-memory session validation and per-user read caches (category hints, merchants, security status) with sliding/absolute TTLs and UTC-midnight expiry, while reserving Upstash Redis for OTP/verification flows and budget read-through caching. Checking Redis before PostgreSQL on repeated budget reads reduced repeat DB reads by about 40%.
- **Recurring worker**: a hosted background worker replaced Hangfire, running daily at 01:00 UTC (06:30 IST) and catching up ~45 seconds after startup. Failed runs leave the due date pending for retry.
- **Calculators & auto-categorisation**: built-in what-if calculators for investments/SIPs, cashback wallets, term/health insurance and goals, plus `CategorySuggestionService` predicting categories and merchants across Single, Bulk/Excel and Quick Add.

## Migrations, CI/CD and releases

Versioned SQL scripts in **Flyway** own the schema (migrated in CI ahead of deploy), replacing EF Core migrations for predictable rollouts. Both repositories use Conventional Commits with automated release versioning and DB-backed release notes. GitHub Actions runs xUnit and Cypress/Playwright tests; Cloudflare Pages hosts the PWA, Render hosts the API, Neon hosts PostgreSQL, Upstash hosts Redis and Brevo delivers transactional emails.

## Lessons learnt

The calendar check taught me to test date boundaries separately from balance signs.
