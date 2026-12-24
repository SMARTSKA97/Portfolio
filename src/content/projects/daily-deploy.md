---
flow: ["Edit draft", "Save revision", "Publish article", "Refresh feed"]
title: Daily Deploy
screenshot: /projects/daily-deploy.webp
screenshotAlt: Daily Deploy homepage with the engineering activity map.
summary: An engineering publication with an editorial studio for drafting, reviewing and publishing technical stories.
highlight: ["Publishing changes", "An article can change or disappear after its first publication.", "The sync tests cover incremental updates, mirrored media and removing unpublished posts."]
category: Developer tools
repo: https://github.com/SMARTSKA97/TheDailyDeploy
site: https://thedailydeploy.ska97homelab.uk
order: 12
tags: [Publishing, Notion, Activity history, RSS, Editorial workflow]
---
## A working journal for engineering decisions

A commit tells me what changed. An article gives me space to explain why. Daily Deploy connects a public archive and activity map to an editor where I can prepare stories, preview them and control their publication status.

## Editing without overwriting newer work

I can work in the studio while the underlying Notion record is also being edited. The write-back tests cover a stale save. If the last edit time has changed, the update returns a conflict so I can reconcile the newer version.

A substantial change creates a new revision, clears approval and returns the article to draft. Reading the saved record back lets the editor check what actually persisted.

## Keeping the public site consistent

Incremental sync tracks which entries changed, mirrors media and handles unpublishing. Taking down a post matters as much as adding one. The sync tests exercise both paths, and the build tests check the generated pages and feed.

## A week in Kolkata

The activity view groups work by the local calendar. A late Sunday edit and an early Monday edit can share a UTC date. I test the week boundary in Asia/Kolkata so the two entries land in the intended weeks. The RSS checks also catch duplicate links.
