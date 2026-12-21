---
title: Homelab Infrastructure
summary: A self-hosted home server for photos, documents, source control and monitoring.
category: Infrastructure
featured: true
order: 3
tags: [Docker Compose, Forgejo, Uptime Kuma]
repo: https://github.com/SMARTSKA97/homelab-infra
---
## Running everyday services

I use Immich for photos, Paperless for documents and Forgejo for Git repositories. They share one home server, but each has its own configuration. When I need to change how one application runs, I want to find its setup quickly.

## One repository for the server

I moved the Docker Compose configurations into a single repository. Each service has its own README so I can look up the setup without retracing the original installation.

## Checking availability

A running container doesn’t guarantee a working application. I use Uptime Kuma to check whether services respond, then use the configuration history to see what changed if something stops working after an update.

[Explore the services](/homelab)