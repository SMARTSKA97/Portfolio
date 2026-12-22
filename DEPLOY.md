# Cloudflare Pages deployment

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
