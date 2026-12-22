---
title: mdviewer
status: Private deployment
privateSite: true
summary: A local Markdown workspace for writing, finding and reorganising notes without maintaining separate copies.
highlight: ["Workspace portability", "Move an entire workspace between browsers with a JSON backup.", "The backup service handles both export and import alongside the editor’s local IndexedDB storage."]
category: Productivity
repo: https://github.com/SMARTSKA97/mdviewer
site: https://mdviewer.ska97homelab.uk
order: 11
tags: [Angular, Markdown, IndexedDB, YAML, Diagrams]
---
## One note in several views

I wanted to write a project note as a document and still see it alongside other work on a board. In mdviewer, a note can carry a title, tags and other properties in its YAML frontmatter. The same underlying document can appear as a table row or a card.

## Editing structured information

For a reading list, I might add a status field and several topic tags. The frontmatter service parses those values, including lists, and serialises changes back to YAML. Its tests cover adding and removing properties as well as opening an ordinary Markdown file with no frontmatter.

## Finding a paragraph again

A title search works when I remember the document name. When I remember only a phrase, full-text search returns snippets and line numbers. That distinction is useful in a workspace where several notes describe the same project. Embedded diagrams also redraw on theme changes so their labels remain readable.

## Moving the workspace

The editor stores data locally in IndexedDB. Before changing browsers I can export the workspace to JSON and import the backup into another browser. Clearing browser storage makes that export particularly important.
