---
flow: ["Create group order", "Collect selections", "Confirm total", "Track payments"]
title: GroupCart
summary: Coordinate a shared order, divide the final bill and track UPI payments from one group session.
highlight: ["Live order updates", "A group can follow changes to an order and see which payments are still pending.", "Server-sent events carry order and payment updates to connected browsers."]
category: Collaboration
repo: https://github.com/SMARTSKA97/groupcart
order: 6
tags: [Shared carts, Server-sent events, UPI, PWA, Settlement]
---
## From an office lunch to a settled bill

One person places a group order, but several people choose items, change their minds and pay at different times. GroupCart keeps those decisions in one session. A participant can share a product link, check the suggested item details or enter an order manually. Frequent items can be saved for another day.

## Who can see what

A participant sees the full details of their own items and anonymous summaries for other people. The organiser needs the complete order to place it and reconcile the bill. Server-sent events keep connected screens updated as items and payments change.

## Handling the final total

The checkout amount can include charges that were absent when the group selected items. The organiser can divide costs equally, proportionally or by custom amounts. Rounding correction keeps the sum of individual shares consistent with the final bill.

## Collecting payments

Dynamic UPI QR codes and deep links give each participant a route to pay. Confirmation is a separate step so opening a payment app alone does not settle the balance. Archived sessions let the organiser check earlier orders and settlements later.
