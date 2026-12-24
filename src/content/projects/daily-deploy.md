---
flow: ["Edit draft", "Save revision", "Publish article", "Refresh feed"]
title: Daily Deploy
role: Solo developer
status: Public deployment
screenshot: /projects/daily-deploy.webp
screenshotAlt: Daily Deploy homepage with the engineering activity map.
summary: An engineering publication with an editorial studio for drafting, reviewing and publishing technical stories.
highlight: ["Publishing changes", "An article can change or disappear after its first publication.", "The sync tests cover incremental updates, mirrored media and removing unpublished posts."]
category: Developer tools
repo: https://github.com/SMARTSKA97/TheDailyDeploy
site: https://thedailydeploy.ska97homelab.uk
order: 12
tags: [Astro, Publishing, Notion, Activity history, RSS, Editorial workflow]
---
## A working journal for engineering decisions

A commit tells me what changed. An article gives me space to explain why. Daily Deploy is a public developer portfolio, engineering journal and automated publishing frontend built with **Astro 6** (`output: 'static'`) for Cloudflare Static Assets and integrated with the Developer Intelligence **Integration Contract v1.0.0**.

## Contract v1.0.0 publishing pipeline

The sync pipeline treats content ingestion as a validated build boundary:

- **Schema & clock gates**: Ajv draft-07 schema validation, cross-field checks and UTC clock verification before accepting entries.
- **Sanitisation & media**: HTML/Markdown sanitisation paired with durable local media mirroring.
- **Incremental manifests**: persistent manifests under `data/publications/` track changed entries and remove unpublished posts from the public build.
- **Local preview**: `npm run dev:preview` and `npm run preview:sync` populate `.preview-cache/` for localhost Notion review while keeping preview routes and drafts excluded from production `./dist/`.

## Editing without overwriting newer work

I can work in the studio while the underlying Notion record is also being edited. Write-back tests verify stale-save conflict detection: if the last edit time has changed, the update returns a conflict so newer content is never silently overwritten. A substantial edit creates a new revision, clears approval and returns the article to draft.

## Public surface and verification

The generated site exposes `/projects/`, `/roadmap/`, `/journal/`, `/articles/`, `/changelog/`, `/rss.xml`, `/sitemap.xml`, Open Graph metadata, a GitHub-style activity map grouped by `Asia/Kolkata` weeks, and a Light/Dark theme toggle. Automated `node:test` suites cover sync, unpublishing, week boundaries and RSS duplicate-link checks, while `npm run verify-deploy` checks `./dist/` routes, preview exclusion and secret-leak scanning.
