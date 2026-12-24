---
title: Ultra Yatra
role: Solo developer
status: Public deployment
screenshot: /projects/ultra-yatra.webp
screenshotAlt: Ultra Yatra journal and the Tour de Bengal series.
summary: An endurance journal about rides, nutrition, equipment and returning to training after setbacks.
flow: ["Write in Notion", "pull-notion.ts filter & fetch", "Mirror images to Markdown", "Astro static build & deploy"]
highlight: ["Static publishing", "Readers can open a published ride report even when Notion is unavailable.", "Astro reads the published entries at build time. Cloudflare Pages serves the resulting HTML."]
category: Publishing
order: 4
tags: [Astro, Notion, Markdown, Cloudflare Pages]
site: https://ultra-yatra.ska97homelab.uk/
repo: https://github.com/SMARTSKA97/Ultra-Yatra
---
## A logbook for the next long ride

I write Ultra Yatra for riders preparing for longer days on the bike. A finish time leaves out the food I could still eat late in a ride, the equipment I would change and what helped me start training again. Those are the details I want to preserve for the next attempt.

## Notion-to-Markdown build pipeline

Every `npm run dev` or `npm run build` runs `scripts/pull-notion.ts` (using `@notionhq/client` and `notion-to-md`) before invoking **Astro 5**:

- **Strict publish gate**: queries the Notion database and skips any entry whose `Status`/`State` is not explicitly `published`, `live` or `public`.
- **Deterministic ordering & slugs**: sorts by published date descending (falling back to `last_edited_time`) and uses the supplied slug or slugifies the title.
- **Derived metadata**: strips Markdown/code/links to generate a 180-character excerpt, word count and reading time, plus optional `language` and `template` frontmatter.
- **Local asset mirroring**: downloads cover images and inline images into `/notion-assets/` and rewrites Markdown URLs so published posts never rely on expiring Notion S3 links.

## Features and static delivery

The generated site includes `/blog/`, `/tags/`, `/about/`, `/privacy/`, client-side search powered by **Fuse.js** (`/api/search.json`), `/rss.xml`, `/sitemap.xml`, `remark-gfm`, `rehype-slug` and `rehype-autolink-headings`.

## Trade-offs of static publishing

Cloudflare Pages serves pure static HTML. Readers can open any ride report even when Notion is down, at the cost of needing a new import and rebuild for edits to go live—a trade-off that fits an endurance journal published occasionally.
