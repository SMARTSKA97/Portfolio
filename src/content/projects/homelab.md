---
title: Homelab Infrastructure
summary: A Docker Compose repository for running a personal photo library, document archive, Git hosting and monitoring on one home server.
highlight: ["Service boundaries", "Shared databases and caches support several self-hosted applications.", "Separate Docker Compose stacks group networking, shared services and applications so I can review changes by layer."]
category: Infrastructure
featured: true
order: 3
tags: [Docker Compose, Forgejo, Uptime Kuma, Portainer, OpenWrt]
repo: https://github.com/SMARTSKA97/homelab-infra
---
## The services I depend on

Immich stores my photos, Paperless organises documents and Forgejo hosts Git repositories. I run these alongside other services on Ubuntu Server with a third-generation Core i3 and 16 GB of memory. Portainer gives me a single place to manage more than 30 containers.

## Why the repository is split into stacks

Several applications depend on shared networking, databases or caches. I organise the Compose definitions around those dependencies. Starting the network and shared services first gives application containers somewhere to connect. Keeping the stacks separate makes a change to one service easier to review.

## Opening a photo away from home

A browser can reach Immich through a custom domain and Cloudflare Tunnel. The connector on my server establishes the outbound tunnel. A device connected to my Tailscale network can instead reach the library through a private connection. A local request stays on the LAN when it uses the server’s local address.

## Checking a deployment

I use Git history to review configuration changes and Uptime Kuma to check whether applications actually respond. If an update leaves a container running but the application unavailable, I can compare the service configuration with the last working version and inspect the dependencies it needs.

[Trace the network paths](/homelab)
