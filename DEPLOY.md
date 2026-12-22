# Cloudflare Pages deployment

The Git-connected Pages project builds from the repository root with npm run build and serves dist. Use Node 24 and set SITE_URL to the public HTTPS origin. Pages deploys automatically after a push. Leave the separate Workers deploy command out of the Pages build.

The Pages function at functions/api/visitors.js reuses the visitor endpoint. Connect D1 before deploying the dashboard.

## Alternative Workers deployment

Use Cloudflare Workers Builds with static assets and one server endpoint. GitHub Actions runs checks only. Do not enable a second deployment workflow for the same site.

1. In Cloudflare Workers & Pages, connect the GitHub repository SMARTSKA97/portfolio to a Worker named portfolio. For an existing Worker, match name in wrangler.worker.jsonc to that Worker first.
2. Select main as production branch, repository root, build command npm run build and deploy command npm run deploy. Use Node 24 (NODE_VERSION=24). Wrangler serves dist and handles /api/visitors. Leave preview deploys disabled if you want production only.
3. Set SITE_URL in the build environment to the complete public HTTPS origin. It is used in the sitemap, social metadata, project RSS and canonicals. The local fallback is localhost. Rebuild after changing it.
4. After connecting, main pushes trigger deployment. Test the public /projects, /certifications, /beyond-code, /sitemap.xml and /api/visitors paths. A successful GET returns JSON. A 503 means the binding or database needs attention.

## First-party analytics

From the repository root run `npx wrangler login`, then `npm run analytics:setup` with the Cloudflare account that hosts the site. The script creates or reuses portfolio-traffic, applies the idempotent SQL schema and updates the TRAFFIC binding for Pages and Workers. Commit both Wrangler files with the code. No database password belongs in Git. Deploy the site and check /api/visitors for JSON. Do not bind previews to production data. The old GA_SERVICE_ACCOUNT secret is unused and can be removed after switching.

The same-origin POST returns 204 on success. GET reports are cached for 60 seconds. Only public route labels, hourly counters and separate categorical session aggregates are saved. No event history, raw referrers, visitor IDs or IP addresses are written to D1. Timestamps in local storage estimate daily browsers and 30-minute sessions. Repeat days count again. Devices, blocked storage, bots and concurrent tabs can affect totals. Page entries count session starts. GA4 history is separate. Counting starts by default unless declined, storage is unavailable, or GPC/DNT is active. Check applicable consent requirements before deployment.

Run `node scripts/test-worker.mjs` with Node 24 for SQLite tests. Local Astro preview serves static files only. Use Wrangler for end-to-end testing. Configure Cloudflare rate limits for /api/visitors before high traffic. Aggregate rows remain until removed by the database owner.

## Local and automated checks
Run npm ci, npm run build and npm run bundle. The build checks links, duplicate credentials and certificate assets. Run npm run preview -- --port 4527 then npm test with Edge installed for the browser suite. Keep original files out of public if they contain private information.
