# Cloudflare Pages deployment

For the optional Neon backend, see [the database cutover guide](neon/README.md). D1 stays active until explicitly switched.

The Git-connected Pages project builds from the repository root with npm run build and serves dist. Use Node 24 and set SITE_URL to the public HTTPS origin. Pages deploys automatically after a push. Leave the separate Workers deploy command out of the Pages build.

The Pages function at functions/api/visitors.js reuses the visitor endpoint. Connect D1 before deploying the dashboard.

## Alternative Workers deployment

Use Cloudflare Workers Builds with static assets and one server endpoint. GitHub Actions runs checks only. Do not enable a second deployment workflow for the same site.

1. In Cloudflare Workers & Pages, connect the GitHub repository SMARTSKA97/portfolio to a Worker named portfolio. For an existing Worker, match name in wrangler.worker.jsonc to that Worker first.
2. Select main as production branch, repository root, build command npm run build and deploy command npm run deploy. Use Node 24 (NODE_VERSION=24). Wrangler serves dist and handles /api/visitors. Leave preview deploys disabled if you want production only.
3. Set SITE_URL in the build environment to the complete public HTTPS origin. It is used in the sitemap, social metadata, project RSS and canonicals. The default public origin is https://ska97homelab.uk. The build rejects localhost in public metadata. Rebuild after changing it.
4. After connecting, main pushes trigger deployment. Test the public /projects, /certifications, /beyond-code, /sitemap.xml and /api/visitors paths. A successful GET returns JSON. A 503 means the binding or database needs attention.

## First-party analytics

From the repository root run `npx wrangler login`, then `npm run analytics:setup` with the Cloudflare account that hosts the site. The script creates or reuses portfolio-traffic, applies the idempotent SQL schema and updates the TRAFFIC binding for Pages and Workers. Commit both Wrangler files with the code. No database password belongs in Git. Deploy the site and check /api/visitors for JSON. Do not bind previews to production data. The old GA_SERVICE_ACCOUNT secret is unused and can be removed after switching.

The same-origin POST returns 204 on success. Reports use no-store. While the footer or dialog is visible, a small daily summary is checked every 15 seconds. Only public route labels, hourly counters and separate categorical session aggregates are saved. No event history, raw referrers, visitor IDs or IP addresses are written to D1. Timestamps in local storage estimate daily browsers, five-minute activity and 30-minute sessions. Repeat days count again. Devices, blocked storage, bots and concurrent tabs can affect totals. Page entries count session starts. GA4 history is separate. Counting starts by default unless declined, storage is unavailable, or GPC/DNT is active. Check applicable consent requirements before deployment.

Run `node scripts/test-worker.mjs` with Node 24 for SQLite tests. Local Astro preview serves static files only. Use Wrangler for end-to-end testing. Configure Cloudflare rate limits for /api/visitors before high traffic. Aggregate rows remain until removed by the database owner.

## Local and automated checks
Run npm ci, npm run build and npm run bundle. The build checks links, duplicate credentials and certificate assets. Run npm run preview -- --port 4527 then npm test with Edge installed for the browser suite. Keep original files out of public if they contain private information.

## All-time totals

Keep the same TRAFFIC database ID across deployments. The first recorded page view seeds the lifetime counters from existing page history. Subsequent views update lifetime and hourly counts together. Only temporary active-browser signals expire. Back up D1 separately before administrative changes. Deleting or restoring the database can still remove counts.

## Reading visitor analytics

The five-minute indicator counts browser pulses across the current and previous four minute buckets. Background tabs do not send pulses. Average visible time divides reported visible seconds by measured pages, excluding views shorter than one second. A visible tab can be idle. Link and certificate counts measure clicks, including repeats. Tracking starts at deployment. The rankings use the public certificate slugs in scripts/traffic-labels.js and public project paths in worker.js. Extend these lists when adding pages or certificates.

Growth compares calendar days in IST with the preceding equal-length period. Today may still be incomplete. Peak day and milestones use the selected range. The map uses Natural Earth 1:110m country boundaries (public domain), simplified in public/traffic-map.json. Small territories can be absent from the map. Country totals below five sessions are grouped. CSV downloads include aggregate data only.

## Campaign links

Share `https://ska97homelab.uk/?utm_source=linkedin&utm_medium=social&utm_campaign=portfolio_launch` to attribute the launch post. A different tagged campaign begins a session, including for returning visitors. Repeat loads within the session retain the same source. The daily visitor count remains independent. A tagged link indicates which link was used, even when forwarded elsewhere. PDF metrics count link clicks, not completed downloads.

Edit src/attribution.js before sharing new campaign names. Only approved labels and referrer domains are reported. Unknown campaign values are grouped as other. The browser stores the session source and normalized campaign key locally with its visit timestamps. Declining disables collection. Campaign data starts at deployment and does not backfill historical traffic.

## Scheduled reports and backups

Weekly portfolio traffic publishes the preceding seven complete Kolkata days to the GitHub Actions run summary each Monday at 09:05 IST. The workflow only queries the public aggregate API. It does not send a message.

Encrypted traffic backup is disabled by default. To enable, set GitHub Actions variable CLOUDFLARE_ACCOUNT_ID for the account hosting TRAFFIC, secret D1_BACKUP_TOKEN scoped to that account with the minimum D1 export permissions, and secret TRAFFIC_BACKUP_KEY to a unique high-entropy single-line passphrase. Keep a separate offline copy of this key. Set variable TRAFFIC_BACKUPS to enabled and run the workflow manually on main first. Check the uploaded .gpg archive before relying on the schedule. The encrypted artifact is visible to repository readers for up to 30 days. No SQL dump is committed. Leave disabled if this is not appropriate. Weekly exports run Monday at 03:13 IST and may temporarily interrupt D1 requests.

To check a download, use gpg --output traffic.sql --decrypt traffic.sql.gpg in a private directory outside the repository. Restore into an isolated empty database for verification. Compare the lifetime counters with the hourly sum before considering a production restore. Never overwrite the live database with an older export as part of normal setup. D1 Time Travel is separate from this optional workflow.

## Feedback inbox

The POST-only /api/feedback route uses the existing TRAFFIC binding on Pages and Workers. The first valid submission creates the feedback table automatically. The public visitor API and the traffic backup workflow only read the traffic table. There is no public feedback listing. The endpoint validates page labels and payloads, includes a honeypot, and limits new rows to 20 per minute across the whole site. Configure an additional Cloudflare rate limit if abuse occurs.

Use npx wrangler login with the account that owns portfolio-traffic. Run npm run feedback for the newest 50 unread messages. Use npm run feedback -- all for the latest 50, npm run feedback -- summary for average scores and counts by page, or npm run feedback -- reviewed 12, resolved 12 or reopen 12 to update a status. Substitute the real ID. These commands use the remote D1 database and require Cloudflare permissions. Keep results private and treat anything submitted as untrusted text. Before the first message there is no feedback table. Review old messages periodically and delete them through the D1 console when no longer needed.

Average session time uses the sum of visible-tab seconds divided by measured sessions. Timing samples arrive on visibility changes or after 30 seconds. A session that crosses report boundaries, overlapping tabs, idle foreground windows or dropped events can skew estimates. Session and per-page averages start with the new instrumentation. Historical page averages are preserved separately.

## Private owner dashboard

1. In Cloudflare Zero Trust, create one self-hosted Access application with two public hostname entries on ska97homelab.uk. Set the paths to `owner` and `api/owner` respectively. Cover the directory and all descendants. Keep the public /api/feedback submission route outside Access.
2. Use an Allow policy restricted to your exact email and a short session duration. Enable your preferred identity provider or email PIN. Copy the application AUD.
3. In the production Pages project, add encrypted runtime secrets `ACCESS_TEAM` (only the team slug before .cloudflareaccess.com), `ACCESS_AUD` (the application AUD), and `OWNER_EMAIL` (same email as the policy). Leave previews unconfigured. Redeploy after saving. For a standalone Worker set the same secrets there.
4. Open https://ska97homelab.uk/owner/ in a private window and verify Access prompts before the page loads. Check that /api/owner is also protected. Sign in, submit a test message on the portfolio and refresh the dashboard. Resolve the test message.

The static shell contains no feedback. The API verifies the Access signature, issuer, audience, expiration and email on each request. Keep private D1 backups separate from public analytics. No dashboard password is needed.

## Article sync

The Update published articles workflow checks both RSS feeds at minutes 13 and 43 UTC each hour. Scheduled runs may be delayed. Enable Actions and allow the workflow to push to main. A changed snapshot is built and committed for Cloudflare Pages. Run manually from Actions to check sooner. The optional repository_dispatch event article-published can trigger the same job after a source deploy has published its RSS feed.

Daily Deploy articles dated before 22 December 2026 UTC stay hidden via src/publications.js. Ultra Yatra has no cutoff. The homepage shows one link per publication and Writing shows up to three. A feed failure keeps the last successful snapshot for that site.
