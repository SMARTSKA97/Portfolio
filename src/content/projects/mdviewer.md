---
title: mdviewer
role: Solo developer
status: Private deployment
privateSite: true
summary: A local Markdown workspace for writing, finding and reorganising notes without maintaining separate copies.
flow: ["Markdown Document", "IndexedDB Repository", "Frontmatter & Search Index", "Editor / Table / Kanban / Preview"]
highlight: ["Workspace portability", "Move an entire workspace between browsers with a JSON backup.", "The backup service handles both export and import alongside the editor’s local IndexedDB storage."]
roadmap:
  - "Obsidian knowledge layer: wikilinks, backlinks panel and interactive knowledge graph."
  - Slash commands, auto-closing delimiters and collapsible heading folding.
  - Local-first sync engine with optional AES-GCM client-side encryption.
category: Productivity
repo: https://github.com/SMARTSKA97/mdviewer
site: https://mdviewer.ska97homelab.uk
order: 11
tags: [Angular, Markdown, IndexedDB, YAML, Diagrams]
---
## One note in several views

I wanted to write a project note as a document and still see it alongside other work on a board. In mdviewer, the **Document is the Source of Truth**: tabs, editor, preview, sidebar, search, table and board views are all reactive projections over the same underlying model.

## Architecture and storage layer

Built with **Angular 22**, mdviewer separates domain state from UI views:

- **Domain separation**: `Document` (UUID, title, content, `parentId`, tags, aliases, favorite, archived, metadata) is strictly decoupled from `DocumentTab` (`documentId`, dirty state, cursor and scroll position).
- **Repository abstraction**: `DocumentRepository` backs the workspace with native **IndexedDB** (plus a `LocalStorage` fallback when IndexedDB is restricted) and schema versioning (`schemaVersion: 1`).
- **Per-document history**: `EditorHistoryService` keeps independent undo/redo stacks keyed by `documentId`, so switching tabs never scrambles history.
- **Attachments**: pasted images and uploaded files store binary blobs in IndexedDB and resolve via `attachment://` URLs with `URL.createObjectURL()`.

## Editing, search and structured properties

The frontmatter service parses YAML metadata (`--- ... ---`), including lists, and serialises changes back cleanly. Full-text search (`Ctrl+Shift+F`) returns highlighted snippets and line numbers across titles, bodies, tags and folder paths. Embedded diagrams redraw on theme changes so labels stay readable.

## Security hardening and backups

Code block copy buttons use delegated click listeners with `data-action="copy-code"` instead of inline `onclick` handlers, tightening DOMPurify sanitisation. Duplicate heading slugs receive unique counters (`heading`, `heading-1`). Before switching browsers, the backup service exports the workspace to JSON (and imports it back) so local IndexedDB notes stay portable. Unit tests run with Vitest (`ng test`).
