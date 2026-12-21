# Cloudflare Pages deployment

The Git-connected Pages project builds from the repository root with npm run build and serves dist. Use Node 24 and set SITE_URL to the public HTTPS origin. Pages deploys automatically after a push. Leave the separate Workers deploy command out of the Pages build.

The Pages function at functions/api/visitors.js reuses the visitor endpoint. Configure the optional analytics runtime values below in Pages settings if needed.

## Alternative Workers deployment

Use Cloudflare Workers Builds with static assets and one server endpoint. GitHub Actions runs checks only. Do not enable a second deployment workflow for the same site.

1. In Cloudflare Workers & Pages, connect the GitHub repository SMARTSKA97/portfolio to a Worker named portfolio. For an existing Worker, match name in wrangler.worker.jsonc to that Worker first.
2. Select main as production branch, repository root, build command npm run build and deploy command npm run deploy. Use Node 24 (NODE_VERSION=24). Wrangler serves dist and handles /api/visitors. Leave preview deploys disabled if you want production only.
3. Set SITE_URL in the build environment to the complete public HTTPS origin. It is used in the sitemap, social metadata, project RSS and canonicals. The local fallback is localhost. Rebuild after changing it.
4. After connecting, main pushes trigger deployment. Test the public /projects, /certifications, /beyond-code, /sitemap.xml and /api/visitors paths. A 204 from the last endpoint is normal before analytics setup.

## Optional GA4 total
Create a GA4 web stream for this site. Use PUBLIC_GA_ID (G-…) in the Cloudflare production build environment. A visitor can allow or decline measurement from Analytics preferences in the footer. Only opt-ins send events. The total counts measured GA4 users for the configured reporting period. It cannot measure every person or recover missing history.

Enable the Google Analytics Data API and add a dedicated service account as Viewer on this property. In the Worker runtime settings, add GA_PROPERTY_ID (numeric), GA_START_DATE (YYYY-MM-DD, first tracking day) and the encrypted secret GA_SERVICE_ACCOUNT (full service account JSON). Never commit credentials or expose them through a PUBLIC_ variable. The Worker requests totalUsers, caches the result for one hour and returns only the count and start date. If unavailable, the counter stays hidden.

## Local and automated checks
Run npm ci, npm run build and npm run bundle. The build checks links, duplicate credentials and certificate assets. Run npm run preview -- --port 4527 then npm test with Edge installed for the browser suite. Keep original files out of public if they contain private information.
