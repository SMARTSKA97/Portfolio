---
title: Ultra Yatra
screenshot: /projects/ultra-yatra.webp
screenshotAlt: Ultra Yatra journal and the Tour de Bengal series.
summary: An endurance journal about rides, nutrition, equipment and returning to training after setbacks.
highlight: ["Static publishing", "Readers can open a published ride report even when Notion is unavailable.", "Astro reads the published entries at build time. Cloudflare Pages serves the resulting HTML."]
category: Publishing
order: 4
tags: [Astro, Notion, Cloudflare Pages, Markdown]
site: https://ultra-yatra.ska97homelab.uk/
repo: https://github.com/SMARTSKA97/Ultra-Yatra
---
## A logbook for the next long ride

I write Ultra Yatra for riders preparing for longer days on the bike. A finish time leaves out the food I could still eat late in a ride, the equipment I would change and what helped me start training again. Those are the details I want to preserve for the next attempt.

## How an entry reaches readers

I write in Notion alongside unfinished ideas. The import script checks the publication status before converting a page to Markdown. An entry without an explicit published status is skipped. The importer uses a supplied slug when available and otherwise derives one from the title.

## Building the archive

The importer orders entries by publication date, falling back to the last edit time when needed. It derives a short excerpt from the text and downloads cover and inline images. A post, its summary and the images can then travel together through the Astro build.

## The cost of a static site

Cloudflare Pages serves the generated files. Reading an existing article does not require access to my Notion workspace. Changes only appear after another successful import and build, a delay I can accept for a journal that I edit occasionally.
