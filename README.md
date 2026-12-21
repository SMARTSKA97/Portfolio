# Subhrajit Karmakar | Portfolio

Astro builds the portfolio into dist. Cloudflare Pages or Workers serves those assets and optionally reads the aggregate GA4 user count. No credentials are needed for local development.

- Use Node 24, run npm ci, then npm run dev.
- Build and validate with npm run build. Check the Cloudflare bundle using npm run bundle.
- See [Content](CONTENT.md), [Photography](PICTURES.md) and [Deployment](DEPLOY.md).
- Run node scripts/test-worker.mjs for offline reporting tests. Run npm run preview -- --port 4527 and npm test for Edge browser tests.

