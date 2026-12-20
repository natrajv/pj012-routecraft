---
id: p1mj0u
title: RC12 - Save and reopen a complete plan
state: done
priority: high
labels:
    - planner
depends_on:
    - nlbmoy
    - b5pq4i
parent: uxa8y1
created: 2026-12-20T07:11:52Z
updated: 2026-12-20T07:20:27Z
---

Restore an itinerary from persistent records with accurate elapsed times and totals.

## Acceptance criteria
- [x] Save one or more ordered legs against the active trip.
- [x] Reopen with names, IDs, mode, km and HH:MM per leg plus totals.
- [x] Sum unrounded values before formatting.
- [x] Show 26:15 without wrapping.
- [x] Recalculate affected legs after coordinate or mode changes.

## Assumption to confirm
Keep one saved plan per Route Trip.
