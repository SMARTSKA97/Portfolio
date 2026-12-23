# Portfolio analytics on Neon

## Provision once

1. In the intended Neon project and branch, run `CREATE DATABASE analyticsdb;` as owner separately, or select the existing analyticsdb database. Run [portfolio.sql](portfolio.sql) in analyticsdb as owner. It creates only the portfolio schema, its tables and a dedicated portfolio_app login. Use a fresh role name without inherited privileges. Existing roles with the same name must be checked first.
2. Set a strong password for the SQL-created login using `\password portfolio_app` in psql as owner. Use the Neon connection details with this role, the analyticsdb database and TLS. Keep credentials out of Git, chat, logs and PUBLIC_ variables.
3. Set the Cloudflare Pages production secret NEON_DATABASE_URL to the portfolio_app connection URL. For a separate Worker, set it there too. Leave ANALYTICS_DB unset (D1) until the copy is verified. Never use the database owner in the app.
4. Deploy this version in D1 mode. Check the existing counts and the owner inbox. Confirm that the Cloudflare D1 binding TRAFFIC points at the correct database. Take a protected D1 backup including feedback before switching. The regular traffic-only backup excludes feedback.

## Copy and switch

Use a quiet maintenance window. The first run is read-only. For read-only checks set NEON_DATABASE_URL locally to the portfolio_app connection for analyticsdb. Sign into Wrangler with read access to D1.

1. Run `npm run analytics:migrate`. Check source counts and the empty destination. This small-site importer reads the two D1 tables into memory. It rejects empty traffic and limits the transaction payload to 8 MB.
2. Set ANALYTICS_PAUSED=1 in Cloudflare production, redeploy and verify that POST /api/visitors returns 503. Wait for in-flight writes to drain. Stop other writers including CLI feedback updates. Reads of public traffic continue. Visits during this pause are not counted and feedback submissions and inbox requests are temporarily unavailable.
3. Set NEON_ADMIN_URL locally to the owner connection for analyticsdb only for the import. Set ANALYTICS_PAUSED=1 locally as well, then run `npm run analytics:migrate -- --apply`. This local switch is an operator acknowledgement, not a check of the deployed setting. The import locks empty target tables in one transaction, copies lifetime and hourly counters and private messages, advances the identity sequence and checks counts. It never deletes D1 rows. If an error occurs inspect both sides before retrying. Do not clear either database.
4. Run the read-only check again. Compare lifetime totals and feedback counts directly in both databases. Remove the local admin URL. Set ANALYTICS_DB=neon and remove ANALYTICS_PAUSED in Cloudflare, then redeploy. Verify a page visit increments totals, the chart loads, and a test message can be reviewed in /owner/. For local `npm run feedback` set ANALYTICS_DB=neon and NEON_DATABASE_URL locally too.
5. If Neon is unavailable the app returns an error instead of writing to the wrong database. Before any Neon writes, rollback by restoring D1 mode and redeploying. After new writes, pause and reconcile the new rows and counter increments first. D1 is a point-in-time copy only.

## Backups and future projects

When scheduled traffic backups are enabled, set GitHub Actions variable ANALYTICS_DB to neon and secret NEON_BACKUP_URL to a dedicated read-only login with CONNECT on analyticsdb, USAGE on portfolio and SELECT only on portfolio.traffic. Run Encrypted traffic backup manually and verify a restore in isolation. Protect feedback separately using a private backup and recovery policy.

Create separate schemas and SQL logins for finplanner, healthos and dailydeploy when each is onboarded. Grant access only to that app's schema. Do not send financial transactions, health records, credentials or raw feedback to a shared dashboard. For central monitoring expose curated aggregate views to a separate read-only role. Track deployment version, error rate, request latency and uptime checks. Keep CI security scans, audit events and alerting independent of public visitor analytics. Restrict retention and access to security logs separately.
