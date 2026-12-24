---
flow: ["Create group order", "Collect selections", "Confirm total", "Track payments"]
title: GroupCart
role: Full-stack developer
status: Open source
summary: Coordinate a shared order, divide the final bill and track UPI payments from one group session.
highlight: ["Live order updates", "A group can follow changes to an order and see which payments are still pending.", "Server-sent events carry order and payment updates to connected browsers."]
roadmap:
  - Authentication improvements, richer history views and exports (planned for V3).
category: Collaboration
repo: https://github.com/SMARTSKA97/groupcart
order: 6
tags: [Node.js, Express, MongoDB, Server-sent events, UPI, PWA, Docker]
---
## From an office lunch to a settled bill

One person places a group order on Swiggy, Zomato, Blinkit, Zepto or Instamart, while several people choose items, change their minds and pay at different times. GroupCart keeps those decisions in one real-time session with privacy boundaries: participants see full details of their own items and anonymous summaries for others, while the organiser sees the complete order to reconcile the bill.

## Three-tier architecture and data model

GroupCart runs as a containerized stack behind an **Nginx** reverse proxy (only port 80 is exposed; Express on port 3000 stays internal to Docker), backed by **Node.js / Express** and **MongoDB** (Mongoose ODM):

- **Core schemas**: `User`, `App`, `Order` (pending, confirmed, out-of-stock, returned, not-delivered), `Bill` (actual checkout invoice per platform), `Session`, `Favorite` (compound-unique per user/app/item), `Payment` and `Settings`.
- **Real-time updates via SSE**: browsers open an `EventSource('/api/events')`. Express tracks active clients in an in-memory `Set`, cleans up on `req.on('close')` and pushes `order-added`, `payment-updated` and `session-status-changed` events without polling.
- **Session state machine**: every round moves cleanly through `adding → locked → ordered → delivered → settled`, broadcasting transitions to all connected clients.

## Link scraping and settlement math

Shared product links (including Android PWA Share Target and iOS Shortcut `?text=<URL>`) pass through `/api/scrape-url` using `cheerio` with a 10 s timeout and a strict fallback chain: JSON-LD `Product` schema → OpenGraph/Twitter meta tags → price metadata → DOM rupee scanner → raw regex fallback.

When checkout invoices include delivery fees, taxes, packaging and discounts, the settlement engine splits the actual total **proportionally**, **equally** or by **custom** amounts. Smart rounding compares rounded shares against `bill.actualAmount` and adjusts the user with the largest fractional remainder so totals reconcile to the exact rupee.

## UPI payments and security hardening

Once marked `delivered`, each participant gets dynamic UPI QR codes and deep links (GPay, PhonePe, Paytm, BHIM, Slice, CRED) with dated remarks for reconciliation. Tapping **I Have Paid** marks a payment pending verification until the organiser confirms receipt.

Hardening added in V2.1 covers PBKDF2-SHA512 password hashing (310,000 iterations with automatic rehash on login), HS256 JWTs with timing-safe verification and required external `JWT_SECRET`, auth on all write routes and SSE, SSRF blocking (loopback, RFC-1918 and link-local) in the scraper, login rate limiting (10 attempts / 15 min), delegated event listeners instead of inline handlers, strict security headers/CSP and a 2 MB JSON body limit.
