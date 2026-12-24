---
title: Homelab Infrastructure
role: Infrastructure engineer
status: Self-hosted production
summary: A Docker Compose repository for running a personal photo library, document archive, Git hosting and monitoring on one home server.
flow: ["Cloudflare Tunnel / LAN", "Nginx Proxy Manager", "shared-backend-tier", "Compose stacks (infra / data / utility)"]
highlight: ["Service boundaries", "Shared databases and caches support several self-hosted applications.", "Separate Docker Compose stacks group networking, shared services and applications so I can review changes by layer."]
category: Infrastructure
featured: true
order: 3
tags: [Docker Compose, Nginx Proxy Manager, Forgejo, Uptime Kuma, Portainer, OpenWrt]
repo: https://github.com/SMARTSKA97/homelab-infra
---
## The services I depend on

Immich stores my photos, Paperless-ngx organises documents, Vaultwarden holds credentials and Forgejo hosts internal Git repositories. I run these alongside other services on Ubuntu Server with a third-generation Core i3 and 16 GB of memory. Portainer gives me a single place to deploy and manage more than 30 containers via Git repository sync.

## Multi-tier Docker Compose architecture

Services communicate over an isolated external Docker bridge network (`shared-backend-tier`), keeping backend databases and caches off the LAN while allowing clean internal hostname routing:

- **Edge tier (`infra/`)** — Nginx Proxy Manager (TLS termination, Let's Encrypt / Cloudflare DNS challenge), Homepage dashboard, Uptime Kuma health probes and Watchtower auto-updates.
- **Data tier (`data/`)** — shared PostgreSQL, caching layer and RabbitMQ message broker.
- **Utility tier (`utility/`)** — Paperless-ngx, Stirling-PDF, IT-Tools, qBittorrent and Dozzle live container logs.
- **Core services & projects** — Forgejo, Vaultwarden and custom stacks (including FinPlanner Beta) connecting directly to `shared-backend-tier`.

Starting `shared-backend-tier` and `data/` before `infra/` and `utility/` guarantees dependencies exist cleanly. Splitting the repository by layer makes every configuration change small and easy to review in Git history.

## Ingress, security and remote access

A browser reaches selected apps externally through a custom domain and **Cloudflare Tunnel** (`cloudflared`), which maintains an outbound-only connection with no router port-forwarding. Devices on **Tailscale** reach services privately, while local requests stay on the LAN.

- Host ports for backend state services can be bound to loopback in production.
- Mounted volumes enforce least-privilege UID/GID mapping (`PUID=1000`, `PGID=1000`).
- Database backups use `pg_dumpall` (with optional `pg_partman` / `pg_cron` scheduling notes).

## Checking a deployment

I use Git history to review configuration changes and **Uptime Kuma** to verify whether applications actually respond—not just whether their container is running. If an update breaks a service, I compare its Compose definition with the last working commit and inspect live startup output in Dozzle.

[Trace the network paths](/homelab)
