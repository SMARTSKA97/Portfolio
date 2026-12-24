---
flow: ["Inspect commit", "Identify features", "Choose a story", "Review draft"]
title: DeveloperIntelligence
summary: A project concept for finding separate features in development history and turning them into editable engineering stories.
highlight: ["Feature discovery", "One commit can contain several separate features worth documenting.", "I treat discovery and draft history as separate concerns so a new scan can preserve edits."]
category: Developer tools
order: 13
tags: [Feature discovery, Draft history]
---
## Who I’m designing for

I want to help developers revisit a busy stretch of work when they are ready to write a case study. The useful unit for a reader is often a feature or a decision. A single commit may contain several of each.

## An example with three stories

Imagine an initial commit containing a dashboard, a CSV importer and a scheduled job. The dashboard might be a story about choosing what to display. The importer raises questions about malformed rows. The scheduled job raises another question about missed runs.

I want a writer to be able to choose one of those threads and keep a reference to the original change. The other two ideas should remain available for later.

## Protecting the author’s edits

The design separates feature discovery from draft history. If the writer has already explained the reasoning behind a change, a second pass over the repository should preserve that explanation. Modification times alone cannot identify which paragraphs were edited.

## Scope

This is the workflow I’m exploring. The example illustrates the intended behaviour of the project.
