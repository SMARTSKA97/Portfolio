---
title: FinPlanner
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

The dashboard brings together credit cards, EMIs, shared expenses, budgets and recurring transactions. I built it to answer a question that a bank balance alone can’t answer. How much cash is left after commitments?

## One liability, two signs

Suppose I have ₹10,000 in cash and owe ₹2,000 on a card. The dashboard shows the liability as −₹2,000. Subtracting that signed balance again would tell me I could spend ₹12,000.

I keep the amount owed positive for the calculation. ₹10,000 minus ₹2,000 leaves **₹8,000** before other commitments. Only the display uses a negative sign.

## When a month has five Mondays

A weekly expense of ₹500 can cost ₹2,000 or ₹2,500 in a month. The recurring-payment guide counts the matching weekdays between the active start and end dates. A payment that starts halfway through the month only counts from that date.

## Settling a shared bill

Suppose I pay ₹900 for three people sharing dinner equally. My share is ₹300 and the other two people each owe me ₹300. The full ₹900 has already left my account. Until a repayment is confirmed, I still need to plan around that cash outflow.

The split calculator updates net balances when a settlement completes. Pending payments leave the balances alone. Its tests also cover a chain of debts where one person owes a second person who owes a third. Simplifying the payments can settle the group with fewer transfers.

## How the pieces fit

The Angular interface and .NET API live in separate repositories. PostgreSQL stores the data, Redis handles caching and Brevo delivers transactional email.

I replaced Hangfire for recurring transactions with a hosted worker. It checks daily instead of hourly and catches up on startup if a run was missed. That reduces scheduled wake-ups. I haven’t benchmarked the runtime savings.

## Revisiting a budget

I check Redis first when someone opens a budget. On a cache miss, the API reads from PostgreSQL and stores the result in Redis for the next visit. This reduced repeated database reads by about 40%.

## Keeping deployments predictable

I moved from EF Core migrations to versioned SQL scripts in Flyway so I could review the deployment sequence directly in the repository. GitHub Actions runs xUnit and Cypress tests. The frontend is a progressive web app hosted on Cloudflare Pages. Render hosts the API, with Neon for PostgreSQL and Upstash for Redis.

## Lessons and next steps

The calendar check taught me to test date boundaries separately from balance signs. Next I want to improve statement imports and investment growth calculations, including how start dates are handled. Bulk entry and a year-end recap are planned for later.
