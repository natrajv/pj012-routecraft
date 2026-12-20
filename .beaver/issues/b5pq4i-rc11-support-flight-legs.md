---
id: b5pq4i
title: RC11 - Support Flight legs
state: done
priority: high
labels:
    - planner
depends_on:
    - qpxqxs
parent: uxa8y1
created: 2026-12-20T07:11:52Z
updated: 2026-12-20T07:20:27Z
---

Handle air travel before selecting a road provider.

## Acceptance criteria
- [x] Proposed first version uses great-circle distance, a clearly labelled illustrative map arc and manually entered HH:MM duration.
- [x] Validate minutes from 00 to 59.
- [x] Never call road routing for Flight.

## Assumption to confirm
Use estimated distance and manual duration without live schedules.
